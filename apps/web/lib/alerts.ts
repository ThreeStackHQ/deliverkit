import { Resend } from "resend";
import { db, alertLogs, domains, users, eq } from "@deliverkit/db";

const resend = new Resend(process.env.RESEND_API_KEY);

interface AlertOptions {
  domainId: string;
  alertType: string;
  subject: string;
  htmlContent: string;
  details: Record<string, unknown>;
}

function isCritical(alertType: string): boolean {
  return ["blacklist_listed", "spf_fail", "dkim_fail", "dmarc_fail"].includes(
    alertType
  );
}

export async function sendAlert(opts: AlertOptions): Promise<void> {
  const [domain] = await db
    .select({
      domain: domains.domain,
      alertPreference: domains.alertPreference,
      userId: domains.userId,
    })
    .from(domains)
    .where(eq(domains.id, opts.domainId))
    .limit(1);

  if (!domain) return;
  if (domain.alertPreference === "none") return;
  if (
    domain.alertPreference === "critical_only" &&
    !isCritical(opts.alertType)
  )
    return;

  const [user] = await db
    .select({ email: users.email })
    .from(users)
    .where(eq(users.id, domain.userId))
    .limit(1);

  if (!user) return;

  try {
    await resend.emails.send({
      from: "alerts@deliverkit.threestack.io",
      to: user.email,
      subject: opts.subject,
      html: opts.htmlContent,
    });

    await db.insert(alertLogs).values({
      domainId: opts.domainId,
      alertType: opts.alertType,
      details: opts.details,
      emailTo: user.email,
    });
  } catch (err) {
    console.error("Failed to send alert:", err);
  }
}

export function buildAlertHtml(params: {
  domain: string;
  issueTitle: string;
  issueDetails: string;
  fixSteps: string[];
  alertType: string;
}): string {
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? "https://deliverkit.threestack.io";
  const unsubscribeUrl = `${appUrl}/api/alerts/unsubscribe?domain=${encodeURIComponent(params.domain)}`;

  return `<!DOCTYPE html>
<html>
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif">
  <div style="max-width:600px;margin:0 auto;padding:40px 20px">
    <div style="text-align:center;margin-bottom:32px">
      <h1 style="color:#0d9488;font-size:24px;margin:0">DeliverKit</h1>
      <p style="color:#94a3b8;font-size:14px;margin-top:4px">Email Deliverability Alert</p>
    </div>
    <div style="background:#1e293b;border-radius:12px;padding:32px;border:1px solid #334155">
      <h2 style="color:#f1f5f9;font-size:20px;margin:0 0 8px">${params.issueTitle}</h2>
      <p style="color:#94a3b8;font-size:14px;margin:0 0 20px">Domain: <strong style="color:#e2e8f0">${params.domain}</strong></p>
      <div style="background:#0f172a;border-radius:8px;padding:16px;margin-bottom:24px;border-left:4px solid #0d9488">
        <p style="color:#e2e8f0;margin:0;font-size:14px">${params.issueDetails}</p>
      </div>
      ${
        params.fixSteps.length > 0
          ? `
      <h3 style="color:#f1f5f9;font-size:16px;margin:0 0 12px">Recommended Fix Steps</h3>
      <ol style="color:#94a3b8;font-size:14px;padding-left:20px;margin:0 0 24px">
        ${params.fixSteps.map((step) => `<li style="margin-bottom:8px">${step}</li>`).join("")}
      </ol>`
          : ""
      }
      <a href="${appUrl}/dashboard" style="display:inline-block;background:#0d9488;color:white;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:14px">View Dashboard</a>
    </div>
    <p style="text-align:center;color:#475569;font-size:12px;margin-top:24px">
      <a href="${unsubscribeUrl}" style="color:#475569">Unsubscribe from alerts for ${params.domain}</a>
    </p>
  </div>
</body>
</html>`;
}
