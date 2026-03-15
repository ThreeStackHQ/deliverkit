import { auth } from "@/auth";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Globe,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Shield,
  FlaskConical,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface DomainDetail {
  domain: {
    id: string;
    domain: string;
    spfStatus: string;
    dkimStatus: string;
    dmarcStatus: string;
    blacklistStatus: string;
    healthScore: number;
    lastCheckedAt: Date | null;
    alertPreference: string;
  };
  checks: Array<{
    id: string;
    checkType: string;
    result: string;
    details: unknown;
    checkedAt: Date;
  }>;
  blacklistHits: Array<{
    id: string;
    blacklistName: string;
    ipAddress: string | null;
    listedAt: Date;
    delistedAt: Date | null;
  }>;
}

async function getDomainDetail(
  id: string,
  userId: string
): Promise<DomainDetail | null> {
  try {
    const res = await fetch(
      `${process.env.NEXTAUTH_URL ?? "http://localhost:3000"}/api/domains/${id}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as DomainDetail;
    return data;
  } catch {
    return null;
  }
}

function timeAgo(date: Date | null): string {
  if (!date) return "Never";
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function formatDateTime(date: Date | null): string {
  if (!date) return "Never";
  return new Date(date).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const statusConfig = (status: string) => {
  switch (status) {
    case "pass":
      return {
        icon: CheckCircle,
        color: "text-emerald-400",
        bg: "bg-emerald-500/20",
        border: "border-emerald-500/30",
        label: "Pass",
      };
    case "fail":
      return {
        icon: XCircle,
        color: "text-red-400",
        bg: "bg-red-500/20",
        border: "border-red-500/30",
        label: "Fail",
      };
    case "warning":
      return {
        icon: AlertTriangle,
        color: "text-yellow-400",
        bg: "bg-yellow-500/20",
        border: "border-yellow-500/30",
        label: "Warning",
      };
    default:
      return {
        icon: Clock,
        color: "text-slate-400",
        bg: "bg-slate-700/40",
        border: "border-slate-600/30",
        label: "Unknown",
      };
  }
};

const healthRingColor = (score: number) => {
  if (score >= 80) return "#10b981"; // emerald
  if (score >= 50) return "#f59e0b"; // yellow
  return "#ef4444"; // red
};

const recommendations: Record<string, string[]> = {
  spf: [
    'Add an SPF record: v=spf1 include:_spf.yourdomain.com ~all',
    "Ensure your SPF record includes all sending IPs/services.",
    "Avoid exceeding 10 DNS lookups in your SPF record.",
  ],
  dkim: [
    "Generate a DKIM key pair and publish the public key as a TXT record.",
    'Example: default._domainkey TXT "v=DKIM1; k=rsa; p=<public_key>"',
    "Ensure your sending server signs outgoing emails with the private key.",
  ],
  dmarc: [
    'Add a DMARC record: _dmarc TXT "v=DMARC1; p=quarantine; rua=mailto:dmarc@yourdomain.com"',
    "Start with p=none to collect reports before enforcing policy.",
    "Align your DMARC policy with your SPF and DKIM setup.",
  ],
  mx: [
    "Add MX records pointing to your mail server.",
    "Example: @ MX 10 mail.yourdomain.com",
    "Ensure your MX server is reachable and properly configured.",
  ],
  blacklist: [
    "Check which blacklists you are listed on and follow their delisting process.",
    "Review your email sending practices to avoid spam complaints.",
    "Use a dedicated IP for sending if possible.",
  ],
};

// Health score ring SVG
function HealthRing({ score }: { score: number }) {
  const r = 54;
  const circ = 2 * Math.PI * r;
  const filled = (score / 100) * circ;
  const color = healthRingColor(score);
  const textColor =
    score >= 80 ? "text-emerald-400" : score >= 50 ? "text-yellow-400" : "text-red-400";

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="relative w-36 h-36">
        <svg
          className="w-full h-full -rotate-90"
          viewBox="0 0 128 128"
        >
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke="#1e293b"
            strokeWidth="10"
          />
          <circle
            cx="64"
            cy="64"
            r={r}
            fill="none"
            stroke={color}
            strokeWidth="10"
            strokeDasharray={`${filled} ${circ}`}
            strokeLinecap="round"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-bold ${textColor}`}>{score}</span>
          <span className="text-xs text-slate-500 font-medium">/ 100</span>
        </div>
      </div>
      <span className="text-sm text-slate-400 font-medium">Health Score</span>
    </div>
  );
}

export default async function DomainDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const data = await getDomainDetail(params.id, session.user.id);
  if (!data) notFound();

  const { domain, checks, blacklistHits } = data;

  const activeBlacklists = blacklistHits.filter((h) => !h.delistedAt);
  const failingChecks = [
    ...(domain.spfStatus !== "pass" ? ["spf"] : []),
    ...(domain.dkimStatus !== "pass" ? ["dkim"] : []),
    ...(domain.dmarcStatus !== "pass" ? ["dmarc"] : []),
    ...(activeBlacklists.length > 0 ? ["blacklist"] : []),
  ];

  const dnsChecks = [
    { label: "SPF", status: domain.spfStatus },
    { label: "DKIM", status: domain.dkimStatus },
    { label: "DMARC", status: domain.dmarcStatus },
    { label: "MX", status: domain.blacklistStatus === "unknown" ? "unknown" : "pass" },
  ];

  const recentChecks = checks.slice(0, 10);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Back link + title */}
      <div className="flex items-center gap-3">
        <Link
          href="/dashboard/domains"
          className="text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <Globe className="h-5 w-5 text-teal-400" />
            <h2 className="text-xl font-semibold text-white">{domain.domain}</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Last checked: {timeAgo(domain.lastCheckedAt)}
          </p>
        </div>
      </div>

      {/* Health Score + DNS Status */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Health score card */}
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="flex items-center justify-center py-8">
            <HealthRing score={domain.healthScore} />
          </CardContent>
        </Card>

        {/* DNS Status badges */}
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="px-5 pt-5 pb-3">
            <CardTitle className="text-sm font-semibold text-white">
              DNS Status
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="grid grid-cols-2 gap-3">
              {dnsChecks.map((check) => {
                const cfg = statusConfig(check.status);
                const Icon = cfg.icon;
                return (
                  <div
                    key={check.label}
                    className={`flex items-center gap-2 p-3 rounded-lg border ${cfg.bg} ${cfg.border}`}
                  >
                    <Icon className={`h-4 w-4 ${cfg.color}`} />
                    <div>
                      <p className="text-xs font-bold text-white">
                        {check.label}
                      </p>
                      <p className={`text-xs ${cfg.color} font-medium`}>
                        {cfg.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Last checked */}
            {domain.lastCheckedAt && (
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <Clock className="h-3.5 w-3.5" />
                Checked {formatDateTime(domain.lastCheckedAt)}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Blacklist Section */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white">
              Blacklist Status
            </CardTitle>
            {activeBlacklists.length === 0 ? (
              <Badge className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 text-xs">
                ✓ Clean
              </Badge>
            ) : (
              <Badge className="bg-red-500/20 text-red-400 border border-red-500/30 text-xs">
                {activeBlacklists.length} Active Hit
                {activeBlacklists.length !== 1 ? "s" : ""}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          {activeBlacklists.length === 0 ? (
            <p className="text-sm text-slate-400">
              Your domain is not listed on any known blacklists. 🎉
            </p>
          ) : (
            <div className="space-y-2">
              {activeBlacklists.map((hit) => (
                <div
                  key={hit.id}
                  className="flex items-center justify-between py-2.5 px-3 bg-red-500/5 border border-red-500/20 rounded-lg"
                >
                  <div>
                    <p className="text-sm font-medium text-red-300">
                      {hit.blacklistName}
                    </p>
                    {hit.ipAddress && (
                      <p className="text-xs text-slate-500">{hit.ipAddress}</p>
                    )}
                  </div>
                  <span className="text-xs text-slate-500">
                    Listed {timeAgo(hit.listedAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Fix Recommendations */}
      {failingChecks.length > 0 && (
        <Card className="bg-slate-900 border-slate-800 border-l-4 border-l-yellow-500">
          <CardHeader className="px-5 pt-5 pb-3">
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-yellow-400" />
              Fix Recommendations
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5 space-y-4">
            {failingChecks.map((key) => (
              <div key={key}>
                <p className="text-xs font-bold text-yellow-400 uppercase mb-2">
                  {key.toUpperCase()} Issues
                </p>
                <ul className="space-y-1.5">
                  {(recommendations[key] ?? []).map((tip, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <span className="text-teal-400 mt-0.5">→</span>
                      <code className="text-xs text-slate-300 font-mono bg-slate-800 px-2 py-0.5 rounded break-all">
                        {tip}
                      </code>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Recent Check History */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
              <Shield className="h-4 w-4 text-teal-400" />
              Check History
            </CardTitle>
            <Link
              href={`/dashboard/domains/${domain.id}/inbox-test`}
              className="flex items-center gap-1.5 text-xs text-teal-400 hover:text-teal-300 transition-colors"
            >
              <FlaskConical className="h-3.5 w-3.5" />
              Inbox Test
            </Link>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          {recentChecks.length === 0 ? (
            <p className="text-sm text-slate-400">No checks yet.</p>
          ) : (
            <div className="relative">
              {/* Timeline line */}
              <div className="absolute left-4 top-0 bottom-0 w-px bg-slate-800" />
              <div className="space-y-0">
                {recentChecks.map((check, idx) => {
                  const cfg = statusConfig(check.result);
                  const Icon = cfg.icon;
                  return (
                    <div key={check.id} className="flex items-start gap-4 py-2.5 pl-1">
                      {/* Timeline dot */}
                      <div
                        className={`relative z-10 flex-shrink-0 w-6 h-6 rounded-full ${cfg.bg} border ${cfg.border} flex items-center justify-center`}
                      >
                        <Icon className={`h-3 w-3 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 flex items-center justify-between min-w-0 pt-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white uppercase">
                            {check.checkType}
                          </span>
                          <Badge
                            className={`text-xs border px-1.5 py-0 ${cfg.bg} ${cfg.color} ${cfg.border}`}
                          >
                            {check.result}
                          </Badge>
                        </div>
                        <span className="text-xs text-slate-500 flex-shrink-0 ml-2">
                          {timeAgo(check.checkedAt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
