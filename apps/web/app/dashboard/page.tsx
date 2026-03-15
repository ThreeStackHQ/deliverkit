import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db, domains, domainChecks, blacklistHits, eq, count } from "@deliverkit/db";
import { Globe, Shield, Bell, Activity } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";

async function getDashboardStats(userId: string) {
  try {
    // Domain count
    const [domainCount] = await db
      .select({ value: count() })
      .from(domains)
      .where(eq(domains.userId, userId));

    // Get all user domains
    const userDomains = await db
      .select({
        id: domains.id,
        domain: domains.domain,
        healthScore: domains.healthScore,
        spfStatus: domains.spfStatus,
        dkimStatus: domains.dkimStatus,
        dmarcStatus: domains.dmarcStatus,
        blacklistStatus: domains.blacklistStatus,
        lastCheckedAt: domains.lastCheckedAt,
      })
      .from(domains)
      .where(eq(domains.userId, userId));

    // Total checks run
    let checksRun = 0;
    if (userDomains.length > 0) {
      const domainIds = userDomains.map((d) => d.id);
      for (const did of domainIds) {
        const [c] = await db
          .select({ value: count() })
          .from(domainChecks)
          .where(eq(domainChecks.domainId, did));
        checksRun += Number(c?.value ?? 0);
      }
    }

    // Active blacklist hits
    let activeAlerts = 0;
    if (userDomains.length > 0) {
      for (const d of userDomains) {
        const [c] = await db
          .select({ value: count() })
          .from(blacklistHits)
          .where(eq(blacklistHits.domainId, d.id));
        activeAlerts += Number(c?.value ?? 0);
      }
    }

    // Average health score
    const avgHealth =
      userDomains.length > 0
        ? Math.round(
            userDomains.reduce((sum, d) => sum + d.healthScore, 0) /
              userDomains.length
          )
        : null;

    return {
      domainsCount: Number(domainCount?.value ?? 0),
      checksRun,
      activeAlerts,
      avgHealth,
      recentDomains: userDomains.slice(0, 5),
    };
  } catch {
    return {
      domainsCount: 0,
      checksRun: 0,
      activeAlerts: 0,
      avgHealth: null,
      recentDomains: [],
    };
  }
}

const healthColor = (score: number | null) => {
  if (score === null) return "text-slate-400";
  if (score >= 80) return "text-emerald-400";
  if (score >= 50) return "text-yellow-400";
  return "text-red-400";
};

const statusBadgeClass = (status: string) => {
  switch (status) {
    case "pass":
      return "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30";
    case "fail":
      return "bg-red-500/20 text-red-400 border border-red-500/30";
    case "warning":
      return "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30";
    default:
      return "bg-slate-700/50 text-slate-400 border border-slate-600/30";
  }
};

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const stats = await getDashboardStats(session.user.id);

  const kpiCards = [
    {
      title: "Domains Monitored",
      value: stats.domainsCount,
      icon: Globe,
      color: "text-teal-400",
      bg: "bg-teal-600/10",
      href: "/dashboard/domains",
    },
    {
      title: "Checks Run",
      value: stats.checksRun,
      icon: Shield,
      color: "text-blue-400",
      bg: "bg-blue-600/10",
      href: "/dashboard/checks",
    },
    {
      title: "Active Alerts",
      value: stats.activeAlerts,
      icon: Bell,
      color: stats.activeAlerts > 0 ? "text-red-400" : "text-slate-400",
      bg: stats.activeAlerts > 0 ? "bg-red-600/10" : "bg-slate-700/30",
      href: "/dashboard/alerts",
    },
    {
      title: "Avg Health Score",
      value: stats.avgHealth !== null ? `${stats.avgHealth}` : "—",
      icon: Activity,
      color: healthColor(stats.avgHealth),
      bg: "bg-slate-700/30",
      href: "/dashboard/domains",
    },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Welcome */}
      <div>
        <h2 className="text-xl font-semibold text-white">
          Welcome back
          {session.user.name ? `, ${session.user.name}` : ""}
        </h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Here&apos;s your email deliverability overview.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link key={card.title} href={card.href}>
              <Card className="bg-slate-900 border-slate-800 hover:border-slate-700 transition-colors cursor-pointer">
                <CardHeader className="flex flex-row items-center justify-between pb-2 pt-4 px-5">
                  <CardTitle className="text-xs font-medium text-slate-400 uppercase tracking-wide">
                    {card.title}
                  </CardTitle>
                  <div className={`p-1.5 rounded-lg ${card.bg}`}>
                    <Icon className={`h-4 w-4 ${card.color}`} />
                  </div>
                </CardHeader>
                <CardContent className="px-5 pb-4">
                  <p className={`text-2xl font-bold ${card.color}`}>
                    {card.value}
                  </p>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Recent Domains */}
      {stats.recentDomains.length > 0 ? (
        <Card className="bg-slate-900 border-slate-800">
          <CardHeader className="px-5 pt-5 pb-3">
            <CardTitle className="text-sm font-semibold text-white">
              Recent Domains
            </CardTitle>
          </CardHeader>
          <CardContent className="px-5 pb-5">
            <div className="space-y-2">
              {stats.recentDomains.map((domain) => (
                <Link
                  key={domain.id}
                  href={`/dashboard/domains/${domain.id}`}
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-slate-800/60 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <Globe className="h-4 w-4 text-slate-500 group-hover:text-teal-400 transition-colors" />
                    <span className="text-sm font-medium text-slate-200">
                      {domain.domain}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {(
                      [
                        { label: "SPF", status: domain.spfStatus },
                        { label: "DKIM", status: domain.dkimStatus },
                        { label: "DMARC", status: domain.dmarcStatus },
                      ] as { label: string; status: string }[]
                    ).map((item) => (
                      <span
                        key={item.label}
                        className={`text-xs px-1.5 py-0.5 rounded font-medium ${statusBadgeClass(item.status)}`}
                      >
                        {item.label}
                      </span>
                    ))}
                    <span
                      className={`text-sm font-bold ml-2 ${healthColor(domain.healthScore)}`}
                    >
                      {domain.healthScore}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
            <div className="mt-3 pt-3 border-t border-slate-800">
              <Link
                href="/dashboard/domains"
                className="text-xs text-teal-400 hover:text-teal-300 transition-colors"
              >
                View all domains →
              </Link>
            </div>
          </CardContent>
        </Card>
      ) : (
        <Card className="bg-slate-900 border-slate-800 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <Globe className="h-10 w-10 text-slate-600 mb-3" />
            <h3 className="text-sm font-medium text-slate-300 mb-1">
              No domains yet
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Add your first domain to start monitoring email deliverability.
            </p>
            <Link
              href="/dashboard/domains"
              className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Add Domain
            </Link>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
