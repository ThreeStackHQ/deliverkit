import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { db, domains, domainChecks, eq, desc } from "@deliverkit/db";
import { Shield, CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

async function getRecentChecks(userId: string) {
  try {
    const userDomains = await db
      .select({ id: domains.id, domain: domains.domain })
      .from(domains)
      .where(eq(domains.userId, userId));

    if (userDomains.length === 0) return [];

    const allChecks: Array<{
      id: string;
      domainId: string;
      domain: string;
      checkType: string;
      result: string;
      checkedAt: Date;
    }> = [];

    for (const d of userDomains) {
      const checks = await db
        .select()
        .from(domainChecks)
        .where(eq(domainChecks.domainId, d.id))
        .orderBy(desc(domainChecks.checkedAt))
        .limit(20);

      allChecks.push(
        ...checks.map((c) => ({
          id: c.id,
          domainId: c.domainId,
          domain: d.domain,
          checkType: c.checkType,
          result: c.result,
          checkedAt: c.checkedAt,
        }))
      );
    }

    return allChecks.sort(
      (a, b) => b.checkedAt.getTime() - a.checkedAt.getTime()
    );
  } catch {
    return [];
  }
}

const resultIcon = (result: string) => {
  switch (result) {
    case "pass":
      return <CheckCircle className="h-4 w-4 text-emerald-400" />;
    case "fail":
      return <XCircle className="h-4 w-4 text-red-400" />;
    default:
      return <AlertTriangle className="h-4 w-4 text-yellow-400" />;
  }
};

const resultBadgeVariant = (result: string) => {
  switch (result) {
    case "pass":
      return "bg-emerald-500/20 text-emerald-400 border-emerald-500/30";
    case "fail":
      return "bg-red-500/20 text-red-400 border-red-500/30";
    default:
      return "bg-yellow-500/20 text-yellow-400 border-yellow-500/30";
  }
};

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

export default async function ChecksPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const checks = await getRecentChecks(session.user.id);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Checks</h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Recent DNS and deliverability checks across all your domains.
        </p>
      </div>

      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Shield className="h-4 w-4 text-teal-400" />
            Check History
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          {checks.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <Shield className="h-8 w-8 text-slate-600 mb-3" />
              <p className="text-sm text-slate-400">No checks run yet.</p>
              <p className="text-xs text-slate-500 mt-1">
                Add a domain to start monitoring.
              </p>
            </div>
          ) : (
            <div className="space-y-1">
              {checks.map((check) => (
                <div
                  key={check.id}
                  className="flex items-center gap-3 py-2.5 px-3 rounded-lg hover:bg-slate-800/50 transition-colors"
                >
                  {resultIcon(check.result)}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-200 truncate">
                        {check.domain}
                      </span>
                      <span className="text-xs text-slate-500 uppercase font-medium">
                        {check.checkType}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge
                      className={`text-xs border ${resultBadgeVariant(check.result)}`}
                    >
                      {check.result}
                    </Badge>
                    <span className="text-xs text-slate-500 w-16 text-right">
                      {timeAgo(check.checkedAt)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
