import * as dns from "node:dns";
import { promisify } from "node:util";
import { Worker, type Job } from "bullmq";
import { getRedisConnection } from "./redis";
import { db, domains, domainChecks, eq } from "@deliverkit/db";
import { sendDnsAlert } from "./alert-sender";

const resolveTxt = promisify(dns.resolveTxt);
const resolveMx = promisify(dns.resolveMx);

interface DnsCheckJob {
  domainId: string;
  domain: string;
}

interface CheckResult {
  status: "pass" | "fail" | "warning";
  details: string;
}

export async function checkSpf(domain: string): Promise<CheckResult> {
  try {
    const records = await resolveTxt(domain);
    const spfRecord = records.flat().find((r) => r.startsWith("v=spf1"));

    if (!spfRecord) {
      return { status: "fail", details: "No SPF record found" };
    }

    if (spfRecord.includes("+all")) {
      return {
        status: "fail",
        details: "SPF uses +all (allows any server — dangerous!)",
      };
    }
    if (spfRecord.includes("-all")) {
      return {
        status: "pass",
        details: `Valid SPF with hard fail: ${spfRecord}`,
      };
    }
    if (spfRecord.includes("~all") || spfRecord.includes("?all")) {
      return {
        status: "warning",
        details: `SPF uses soft/neutral policy: ${spfRecord}`,
      };
    }

    return {
      status: "warning",
      details: `SPF record exists but missing explicit -all: ${spfRecord}`,
    };
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOTFOUND" || code === "ENODATA") {
      return {
        status: "fail",
        details: "DNS lookup failed — domain may not exist",
      };
    }
    return { status: "warning", details: `SPF check error: ${String(err)}` };
  }
}

export async function checkDkim(domain: string): Promise<CheckResult> {
  const selectors = [
    "default",
    "google",
    "s1",
    "s2",
    "selector1",
    "selector2",
    "k1",
    "mail",
    "dkim",
  ];

  for (const selector of selectors) {
    try {
      const records = await resolveTxt(`${selector}._domainkey.${domain}`);
      const dkimRecord = records
        .flat()
        .find((r) => r.includes("v=DKIM1") || r.includes("p="));
      if (dkimRecord) {
        return {
          status: "pass",
          details: `DKIM found on selector "${selector}"`,
        };
      }
    } catch {
      // Continue to next selector
    }
  }

  return {
    status: "warning",
    details: `No DKIM found for selectors: ${selectors.join(", ")}`,
  };
}

export async function checkDmarc(domain: string): Promise<CheckResult> {
  try {
    const records = await resolveTxt(`_dmarc.${domain}`);
    const dmarcRecord = records.flat().find((r) => r.startsWith("v=DMARC1"));

    if (!dmarcRecord) {
      return { status: "fail", details: "No DMARC record found" };
    }

    if (dmarcRecord.includes("p=none")) {
      return {
        status: "warning",
        details: `DMARC exists but policy is 'none' (monitoring only): ${dmarcRecord}`,
      };
    }
    if (dmarcRecord.includes("p=quarantine")) {
      return {
        status: "warning",
        details: `DMARC quarantine policy: ${dmarcRecord}`,
      };
    }
    if (dmarcRecord.includes("p=reject")) {
      return {
        status: "pass",
        details: `DMARC reject policy (strongest): ${dmarcRecord}`,
      };
    }

    return {
      status: "warning",
      details: `DMARC exists but policy unclear: ${dmarcRecord}`,
    };
  } catch {
    return { status: "fail", details: "No DMARC record found" };
  }
}

export async function checkMx(domain: string): Promise<CheckResult> {
  try {
    const records = await resolveMx(domain);
    if (records.length === 0) {
      return { status: "fail", details: "No MX records found" };
    }
    return {
      status: "pass",
      details: `${records.length} MX record(s): ${records.map((r) => r.exchange).join(", ")}`,
    };
  } catch {
    return { status: "fail", details: "No MX records found" };
  }
}

export async function runDnsCheck(
  domainId: string,
  domainName: string
): Promise<void> {
  const [spf, dkim, dmarc, mx] = await Promise.all([
    checkSpf(domainName),
    checkDkim(domainName),
    checkDmarc(domainName),
    checkMx(domainName),
  ]);

  // Get previous status for alert comparison
  const [currentDomain] = await db
    .select({
      spfStatus: domains.spfStatus,
      dkimStatus: domains.dkimStatus,
      dmarcStatus: domains.dmarcStatus,
    })
    .from(domains)
    .where(eq(domains.id, domainId))
    .limit(1);

  // Store check results
  await db.insert(domainChecks).values([
    {
      domainId,
      checkType: "spf",
      result: spf.status,
      details: { message: spf.details },
    },
    {
      domainId,
      checkType: "dkim",
      result: dkim.status,
      details: { message: dkim.details },
    },
    {
      domainId,
      checkType: "dmarc",
      result: dmarc.status,
      details: { message: dmarc.details },
    },
    {
      domainId,
      checkType: "mx",
      result: mx.status,
      details: { message: mx.details },
    },
  ]);

  // Calculate health score
  const statuses = [spf.status, dkim.status, dmarc.status, mx.status];
  const failures = statuses.filter((s) => s === "fail").length;
  const warnings = statuses.filter((s) => s === "warning").length;
  const healthScore = Math.max(0, 100 - failures * 25 - warnings * 10);

  // Update domain status
  await db
    .update(domains)
    .set({
      spfStatus: spf.status,
      dkimStatus: dkim.status,
      dmarcStatus: dmarc.status,
      healthScore,
      lastCheckedAt: new Date(),
    })
    .where(eq(domains.id, domainId));

  // Send alerts for newly failing checks
  if (currentDomain) {
    if (spf.status === "fail" && currentDomain.spfStatus !== "fail") {
      await sendDnsAlert(
        domainId,
        "spf_fail",
        "SPF Check Failed",
        spf.details,
        [
          "Add or fix your SPF record in your DNS settings",
          "Example: v=spf1 include:_spf.google.com -all",
          "Use a hard fail (-all) to prevent email spoofing",
        ]
      );
    }
    if (dkim.status === "fail" && currentDomain.dkimStatus !== "fail") {
      await sendDnsAlert(
        domainId,
        "dkim_fail",
        "DKIM Not Configured",
        dkim.details,
        [
          "Configure DKIM signing in your email provider",
          "Add the DKIM TXT record to your DNS",
          "Verify using: selector._domainkey.yourdomain.com",
        ]
      );
    }
    if (dmarc.status === "fail" && currentDomain.dmarcStatus !== "fail") {
      await sendDnsAlert(
        domainId,
        "dmarc_fail",
        "DMARC Not Found",
        dmarc.details,
        [
          "Add a DMARC record at _dmarc.yourdomain.com",
          "Start with: v=DMARC1; p=none; rua=mailto:dmarc@yourdomain.com",
          "Gradually move to p=quarantine then p=reject",
        ]
      );
    }
  }
}

export function createDnsWorker(): Worker<DnsCheckJob> {
  return new Worker<DnsCheckJob>(
    "dns-check",
    async (job: Job<DnsCheckJob>) => {
      const { domainId, domain } = job.data;
      console.log(`[DNS] Checking ${domain} (${domainId})`);
      await runDnsCheck(domainId, domain);
      console.log(`[DNS] Done checking ${domain}`);
    },
    {
      connection: getRedisConnection(),
      concurrency: 5,
    }
  );
}
