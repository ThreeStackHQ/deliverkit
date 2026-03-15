import { Worker, type Job } from "bullmq";
import { Resend } from "resend";
import { getRedisConnection } from "./redis";
import { db, domains, users, alertLogs, eq } from "@deliverkit/db";

const resend = new Resend(process.env.RESEND_API_KEY);

interface AlertJob {
  domainId: string;
  alertType: string;
  subject: string;
  htmlContent: string;
  details: Record<string, unknown>;
}

function buildAlertHtml(params: {
  domain: string;
  issueTitle: string;
  issueDetails: string;
  fixSteps: string[];
}): string {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "https://deliverkit.threestack.io";
  const unsubscribeUrl = `${appUrl}/api/alerts/unsubscribe?domain=${encodeURIComponent(params.domain)}`;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,sans-serif">
  <div style="max-width:600px;margin:0 auto;padding:40px 20px">
    <h1 style="color:#0d9488;font-size:24px;text-align:center">DeliverKit</h1>
    <div style="background:#1e293b;border-radius:12px;padding:32px;border:1px solid #334155">
      <h2 style="color:#f1f5f9;margin:0 0 8px">${params.issueTitle}</h2>
      <p style="color:#94a3b8;margin:0 0 20px">Domain: <strong style="color:#e2e8f0">${params.domain}</strong></p>
      <div style="background:#0f172a;border-radius:8px;padding:16px;margin-bottom:24px;border-left:4px solid #ef4444">
        <p style="color:#e2e8f0;margin:0;font-size:14px">${params.issueDetails}</p>
      </div>
      ${
        params.fixSteps.length > 0
          ? `
      <h3 style="color:#f1f5f9;font-size:16px;margin:0 0 12px">Fix Steps</h3>
      <ol style="color:#94a3b8;font-size:14px;padding-left:20px;margin:0 0 24px">
        ${params.fixSteps.map((s) => `<li style="margin-bottom:8px">${s}</li>`).join("")}
      </ol>`
          : ""
      }
      <a href="${appUrl}/dashboard" style="display:inline-block;background:#0d9488;color:white;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px">View Dashboard</a>
    </div>
    <p style="text-align:center;color:#475569;font-size:12px;margin-top:24px">
      <a href="${unsubscribeUrl}" style="color:#475569">Unsubscribe from ${params.domain} alerts</a>
    </p>
  </div>
</body>
</html>`;
}

export async function sendDnsAlert(
  domainId: string,
  alertType: string,
  issueTitle: string,
  issueDetails: string,
  fixSteps: string[]
): Promise<void> {
  const [domain] = await db
    .select({
      domain: domains.domain,
      alertPreference: domains.alertPreference,
      userId: domains.userId,
    })
    .from(domains)
    .where(eq(domains.id, domainId))
    .limit(1);

  if (!domain || domain.alertPreference === "none") return;

  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, domain.userId))
    .limit(1);

  if (!user) return;

  const html = buildAlertHtml({
    domain: domain.domain,
    issueTitle,
    issueDetails,
    fixSteps,
  });

  try {
    await resend.emails.send({
      from: "alerts@deliverkit.threestack.io",
      to: user.email,
      subject: `🚨 DeliverKit: ${issueTitle} for ${domain.domain}`,
      html,
    });

    await db.insert(alertLogs).values({
      domainId,
      alertType,
      details: { issueTitle, issueDetails },
      emailTo: user.email,
    });
  } catch (err) {
    console.error("Alert send error:", err);
  }
}

export async function sendBlacklistAlert(
  domainId: string,
  newHits: string[],
  ipAddress: string | undefined
): Promise<void> {
  const [domain] = await db
    .select({
      domain: domains.domain,
      alertPreference: domains.alertPreference,
      userId: domains.userId,
    })
    .from(domains)
    .where(eq(domains.id, domainId))
    .limit(1);

  if (!domain || domain.alertPreference === "none") return;

  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, domain.userId))
    .limit(1);

  if (!user) return;

  const html = buildAlertHtml({
    domain: domain.domain,
    issueTitle: `⛔ Domain Blacklisted on ${newHits.length} List(s)`,
    issueDetails: `Your domain ${domain.domain}${ipAddress ? ` (IP: ${ipAddress})` : ""} was found on: ${newHits.join(", ")}`,
    fixSteps: [
      "Identify the root cause (spam complaints, compromised account, malware)",
      "Clean up the issue and secure your infrastructure",
      "Submit a delisting request to each blacklist operator",
      "Monitor your domain daily until removed from all lists",
    ],
  });

  try {
    await resend.emails.send({
      from: "alerts@deliverkit.threestack.io",
      to: user.email,
      subject: `⛔ URGENT: ${domain.domain} blacklisted on ${newHits.length} list(s)`,
      html,
    });

    await db.insert(alertLogs).values({
      domainId,
      alertType: "blacklist_listed",
      details: { newHits, ipAddress },
      emailTo: user.email,
    });
  } catch (err) {
    console.error("Blacklist alert send error:", err);
  }
}

export function createAlertWorker(): Worker<AlertJob> {
  return new Worker<AlertJob>(
    "alert",
    async (_job: Job<AlertJob>) => {
      // Alert jobs handled inline by dns-checker and blacklist-checker
      // This worker is a stub for future async queueing
    },
    {
      connection: getRedisConnection(),
      concurrency: 10,
    }
  );
}
