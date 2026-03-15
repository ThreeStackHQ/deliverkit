import * as dns from "node:dns";
import { promisify } from "node:util";
import { Worker, type Job } from "bullmq";
import { getRedisConnection } from "./redis";
import { db, domains, blacklistHits, domainChecks, eq, and, isNull } from "@deliverkit/db";
import { sendBlacklistAlert } from "./alert-sender";

const resolve4 = promisify(dns.resolve4);
const resolve = promisify(dns.resolve);

interface BlacklistJob {
  domainId: string;
  domain: string;
}

// 60+ DNS-based blacklists — no paid API needed
const DOMAIN_BLACKLISTS: string[] = [
  // Spamhaus
  "dbl.spamhaus.org",
  // SURBL
  "multi.surbl.org",
  "ab.surbl.org",
  "jp.surbl.org",
  "mw.surbl.org",
  "ph.surbl.org",
  "cr.surbl.org",
  // URIBL
  "multi.uribl.com",
  "black.uribl.com",
  "grey.uribl.com",
  "red.uribl.com",
  // Invaluement
  "ivmuri.invaluement.com",
  "ivmsip.invaluement.com",
  // Lashback
  "ubl.unsubscore.com",
  // SORBS
  "rhsbl.sorbs.net",
  "badconf.rhsbl.sorbs.net",
  "nomail.rhsbl.sorbs.net",
  "spamdomains.rhsbl.sorbs.net",
  // Others
  "dnsrbl.swinog.ch",
  "uribl.swinog.ch",
  "domains.rbl.scrolloutf1.com",
  "uribl.spameatingmonkey.net",
  "fresh15.spameatingmonkey.net",
  "fresh.spameatingmonkey.net",
  "backscatter.spameatingmonkey.net",
  "netbl.spameatingmonkey.net",
  "hostkarma.junkemailfilter.com",
  "nobl.junkemailfilter.com",
];

const IP_BLACKLISTS: string[] = [
  // Spamhaus
  "zen.spamhaus.org",
  "sbl.spamhaus.org",
  "xbl.spamhaus.org",
  "pbl.spamhaus.org",
  // SpamCop
  "bl.spamcop.net",
  // Barracuda
  "b.barracudacentral.org",
  // SORBS
  "dnsbl.sorbs.net",
  "spam.dnsbl.sorbs.net",
  "recent.spam.dnsbl.sorbs.net",
  // CBL
  "cbl.abuseat.org",
  // Backscatterer
  "ips.backscatterer.org",
  // NordSpam
  "ubl.nszones.com",
  // TrustPositif
  "dnsbl.trendmicro.com",
  // Abuse
  "dnsbl.abuse.ch",
  "spam.abuse.ch",
  // MSRBL
  "phishing.rbl.msrbl.net",
  "spam.rbl.msrbl.net",
  "images.rbl.msrbl.net",
  "combined.rbl.msrbl.net",
  // 0spam
  "0spam.fusionzero.com",
  "bl.0spam.org",
  // Others
  "db.wpbl.info",
  "rbl.spamlab.com",
  "bl.score.senderscore.com",
  "access.redhawk.org",
  "rbl.rbldns.ru",
  "spam.pedantic.org",
  "rbl.megarbl.net",
  "bl.mailspike.net",
  "wl.mailspike.net",
  "reputation-ip.rbl.scrolloutf1.com",
  "dnsbl-1.uceprotect.net",
  "dnsbl-2.uceprotect.net",
  "dnsbl-3.uceprotect.net",
  "dnsbl.dronebl.org",
  "rbl.interserver.net",
  "truncate.gbudb.net",
];

async function checkDomainOnList(
  domain: string,
  blacklist: string
): Promise<boolean> {
  try {
    const query = `${domain}.${blacklist}`;
    await resolve(query, "A");
    return true;
  } catch {
    return false;
  }
}

async function checkIpOnList(ip: string, blacklist: string): Promise<boolean> {
  try {
    const reversed = ip.split(".").reverse().join(".");
    const query = `${reversed}.${blacklist}`;
    await resolve(query, "A");
    return true;
  } catch {
    return false;
  }
}

export async function runBlacklistCheck(
  domainId: string,
  domainName: string
): Promise<void> {
  const activeHits = await db
    .select({ blacklistName: blacklistHits.blacklistName })
    .from(blacklistHits)
    .where(
      and(
        eq(blacklistHits.domainId, domainId),
        isNull(blacklistHits.delistedAt)
      )
    );

  const activeHitNames = new Set(activeHits.map((h) => h.blacklistName));
  const newHits: string[] = [];
  const allCurrentHits: string[] = [];

  // Resolve IP for IP-based checks
  let domainIp: string | undefined;
  try {
    const ips = await resolve4(domainName);
    domainIp = ips[0];
  } catch {
    // Domain might not have A record
  }

  // Check domain blacklists in parallel batches
  const batchSize = 10;
  for (let i = 0; i < DOMAIN_BLACKLISTS.length; i += batchSize) {
    const batch = DOMAIN_BLACKLISTS.slice(i, i + batchSize);
    const results = await Promise.allSettled(
      batch.map(async (bl) => ({
        bl,
        listed: await checkDomainOnList(domainName, bl),
      }))
    );

    for (const result of results) {
      if (result.status === "fulfilled" && result.value.listed) {
        allCurrentHits.push(result.value.bl);
        if (!activeHitNames.has(result.value.bl)) {
          newHits.push(result.value.bl);
        }
      }
    }
  }

  // Check IP blacklists
  if (domainIp) {
    for (let i = 0; i < IP_BLACKLISTS.length; i += batchSize) {
      const batch = IP_BLACKLISTS.slice(i, i + batchSize);
      const results = await Promise.allSettled(
        batch.map(async (bl) => ({
          bl,
          listed: await checkIpOnList(domainIp!, bl),
        }))
      );

      for (const result of results) {
        if (result.status === "fulfilled" && result.value.listed) {
          const hitName = `${result.value.bl} (IP: ${domainIp})`;
          allCurrentHits.push(hitName);
          if (!activeHitNames.has(hitName)) {
            newHits.push(hitName);
          }
        }
      }
    }
  }

  // Record new hits
  for (const hitName of newHits) {
    await db.insert(blacklistHits).values({
      domainId,
      blacklistName: hitName,
      ipAddress: domainIp,
    });
  }

  // Mark delisted entries
  for (const activeName of activeHitNames) {
    if (!allCurrentHits.includes(activeName)) {
      await db
        .update(blacklistHits)
        .set({ delistedAt: new Date() })
        .where(
          and(
            eq(blacklistHits.domainId, domainId),
            eq(blacklistHits.blacklistName, activeName),
            isNull(blacklistHits.delistedAt)
          )
        );
    }
  }

  // Update domain blacklist status
  const blacklistStatus = allCurrentHits.length > 0 ? "fail" : "pass";
  await db
    .update(domains)
    .set({ blacklistStatus, lastCheckedAt: new Date() })
    .where(eq(domains.id, domainId));

  // Store blacklist check result
  await db.insert(domainChecks).values({
    domainId,
    checkType: "blacklist",
    result: blacklistStatus,
    details: {
      totalChecked: DOMAIN_BLACKLISTS.length + IP_BLACKLISTS.length,
      hits: allCurrentHits.length,
      newHits: newHits.length,
      listedOn: allCurrentHits,
    },
  });

  // Alert for new listings
  if (newHits.length > 0) {
    await sendBlacklistAlert(domainId, newHits, domainIp);
  }
}

export function createBlacklistWorker(): Worker<BlacklistJob> {
  return new Worker<BlacklistJob>(
    "blacklist-check",
    async (job: Job<BlacklistJob>) => {
      const { domainId, domain } = job.data;
      console.log(`[Blacklist] Checking ${domain} (${domainId})`);
      await runBlacklistCheck(domainId, domain);
      console.log(`[Blacklist] Done checking ${domain}`);
    },
    {
      connection: getRedisConnection(),
      concurrency: 3,
    }
  );
}
