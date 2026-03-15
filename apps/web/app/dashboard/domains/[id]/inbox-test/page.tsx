"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  FlaskConical,
  Loader2,
  Lock,
  Play,
  CheckCircle,
  XCircle,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";

interface SeedTest {
  id: string;
  domainId: string;
  provider: string;
  inboxRate: string;
  spamRate: string;
  missingRate: string;
  testedAt: string;
  messageId: string;
}

interface TestRun {
  messageId: string;
  results: SeedTest[];
}

const PROVIDERS = [
  { id: "gmail", name: "Gmail", icon: "G" },
  { id: "outlook", name: "Outlook", icon: "O" },
  { id: "yahoo", name: "Yahoo", icon: "Y" },
  { id: "icloud", name: "iCloud", icon: "i" },
];

const rateColor = (rate: number, type: "inbox" | "spam" | "missing") => {
  if (type === "inbox") {
    if (rate > 90) return "text-emerald-400";
    if (rate > 75) return "text-yellow-400";
    return "text-red-400";
  }
  if (type === "spam") {
    if (rate <= 5) return "text-emerald-400";
    if (rate <= 15) return "text-yellow-400";
    return "text-red-400";
  }
  // missing
  if (rate <= 5) return "text-emerald-400";
  if (rate <= 15) return "text-yellow-400";
  return "text-red-400";
};

const rateBg = (rate: number, type: "inbox" | "spam" | "missing") => {
  if (type === "inbox") {
    if (rate > 90) return "bg-emerald-500/20";
    if (rate > 75) return "bg-yellow-500/20";
    return "bg-red-500/20";
  }
  if (type === "spam") {
    if (rate <= 5) return "bg-emerald-500/20";
    if (rate <= 15) return "bg-yellow-500/20";
    return "bg-red-500/20";
  }
  if (rate <= 5) return "bg-emerald-500/20";
  if (rate <= 15) return "bg-yellow-500/20";
  return "bg-red-500/20";
};

function RateCell({
  value,
  type,
}: {
  value: number;
  type: "inbox" | "spam" | "missing";
}) {
  return (
    <div
      className={`text-center px-2 py-1.5 rounded-lg ${rateBg(value, type)}`}
    >
      <span className={`text-sm font-bold tabular-nums ${rateColor(value, type)}`}>
        {value.toFixed(1)}%
      </span>
    </div>
  );
}

function timeAgo(date: string): string {
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

// Group test results by messageId
function groupByRun(tests: SeedTest[]): Array<{
  messageId: string;
  testedAt: string;
  results: SeedTest[];
}> {
  const map = new Map<string, SeedTest[]>();
  for (const t of tests) {
    if (!map.has(t.messageId)) map.set(t.messageId, []);
    map.get(t.messageId)!.push(t);
  }
  return Array.from(map.entries()).map(([messageId, results]) => ({
    messageId,
    testedAt: results[0]?.testedAt ?? "",
    results,
  }));
}

// Spam recommendations
const spamTips = [
  "Ensure your emails have a proper plain-text alternative part.",
  "Reduce image-to-text ratio in your email templates.",
  "Remove spam-trigger words from subject lines.",
  "Authenticate with DKIM and DMARC to improve trust.",
  "Use a double opt-in process for subscribers.",
  "Honor unsubscribe requests promptly.",
];

interface PageProps {
  params: { id: string };
}

export default function InboxTestPage({ params }: PageProps) {
  const { id: domainId } = params;

  const [userTier, setUserTier] = useState<string>("free");
  const [domainName, setDomainName] = useState<string>("");
  const [tests, setTests] = useState<SeedTest[]>([]);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [runProgress, setRunProgress] = useState(0);
  const [runError, setRunError] = useState<string | null>(null);
  const [latestRun, setLatestRun] = useState<TestRun | null>(null);

  const fetchTests = useCallback(async () => {
    try {
      const [domainRes, testsRes] = await Promise.all([
        fetch(`/api/domains/${domainId}`),
        fetch(`/api/inbox-test?domainId=${domainId}`),
      ]);

      if (domainRes.ok) {
        const d = (await domainRes.json()) as {
          domain: { domain: string };
        };
        setDomainName(d.domain.domain);
      }

      if (testsRes.ok) {
        const t = (await testsRes.json()) as { tests: SeedTest[] };
        setTests(t.tests ?? []);
      }

      // Check tier via subscription (mock fallback)
      try {
        const subRes = await fetch("/api/subscriptions/me");
        if (subRes.ok) {
          const sub = (await subRes.json()) as { tier?: string };
          setUserTier(sub.tier ?? "free");
        }
      } catch {
        setUserTier("free");
      }
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [domainId]);

  useEffect(() => {
    void fetchTests();
  }, [fetchTests]);

  const runTest = async () => {
    setRunning(true);
    setRunProgress(0);
    setRunError(null);

    // Fake progress animation
    const interval = setInterval(() => {
      setRunProgress((p) => {
        if (p >= 90) {
          clearInterval(interval);
          return 90;
        }
        return p + 15;
      });
    }, 400);

    try {
      const res = await fetch("/api/inbox-test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domainId }),
      });
      const json = (await res.json()) as {
        error?: string;
        messageId?: string;
        results?: SeedTest[];
      };

      clearInterval(interval);

      if (!res.ok) {
        setRunError(json.error ?? "Test failed. Please try again.");
        if (json.error?.includes("Pro feature")) {
          setUserTier("free");
        }
        return;
      }

      setRunProgress(100);
      setLatestRun({
        messageId: json.messageId!,
        results: json.results!,
      });
      // Refresh full test history
      await fetchTests();
    } catch {
      clearInterval(interval);
      setRunError("Network error. Please try again.");
    } finally {
      setRunning(false);
      setTimeout(() => setRunProgress(0), 1000);
    }
  };

  const runs = groupByRun(tests);
  const latestResults =
    latestRun?.results ??
    (runs[0]?.results ?? []);

  const hasSpamIssue = latestResults.some(
    (r) => parseFloat(r.spamRate) > 5
  );

  const isFree = userTier === "free";

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link
          href={`/dashboard/domains/${domainId}`}
          className="text-slate-400 hover:text-white transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <div>
          <div className="flex items-center gap-2">
            <FlaskConical className="h-5 w-5 text-teal-400" />
            <h2 className="text-xl font-semibold text-white">
              Inbox Placement Test
            </h2>
          </div>
          {domainName && (
            <p className="text-xs text-slate-500 mt-0.5">{domainName}</p>
          )}
        </div>
      </div>

      {/* PRO gate overlay */}
      {!loading && isFree ? (
        <Card className="bg-slate-900 border-slate-800 relative overflow-hidden">
          {/* Blurred background content */}
          <div className="absolute inset-0 blur-sm pointer-events-none opacity-30">
            <div className="p-5 space-y-4">
              <div className="grid grid-cols-4 gap-2">
                {PROVIDERS.map((p) => (
                  <div key={p.id} className="bg-slate-800 rounded-lg p-3 h-16" />
                ))}
              </div>
            </div>
          </div>
          {/* Lock overlay */}
          <CardContent className="relative z-10 flex flex-col items-center justify-center py-16 text-center">
            <div className="w-14 h-14 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center mb-4">
              <Lock className="h-6 w-6 text-slate-400" />
            </div>
            <h3 className="text-base font-semibold text-white mb-2">
              Pro Feature
            </h3>
            <p className="text-sm text-slate-400 mb-5 max-w-sm">
              Inbox placement testing is available on the Pro plan. Upgrade to
              see exactly where your emails land — Gmail, Outlook, Yahoo, and
              iCloud.
            </p>
            <Link
              href="/dashboard/settings"
              className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
            >
              Upgrade to Pro — $9/mo
            </Link>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Run Test Card */}
          <Card className="bg-slate-900 border-slate-800">
            <CardContent className="px-5 py-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-white">
                    Run New Inbox Test
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sends a seed email and checks inbox placement across major
                    providers.
                  </p>
                </div>
                <Button
                  onClick={() => void runTest()}
                  disabled={running}
                  className="bg-teal-600 hover:bg-teal-700 text-white gap-2 flex-shrink-0"
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Running…
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Run Test
                    </>
                  )}
                </Button>
              </div>

              {/* Progress bar */}
              {running && (
                <div className="mt-4 space-y-1.5">
                  <Progress
                    value={runProgress}
                    className="h-1.5 bg-slate-800 [&>div]:bg-teal-500 transition-all"
                  />
                  <p className="text-xs text-slate-500">
                    Checking Gmail, Outlook, Yahoo, iCloud…
                  </p>
                </div>
              )}

              {runError && (
                <div className="mt-3 flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <XCircle className="h-4 w-4 text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-300">{runError}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Results Grid */}
          {loading ? (
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader className="px-5 pt-5 pb-3">
                <Skeleton className="h-5 w-40 bg-slate-800" />
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="space-y-2">
                  {PROVIDERS.map((p) => (
                    <Skeleton key={p.id} className="h-12 w-full bg-slate-800 rounded-lg" />
                  ))}
                </div>
              </CardContent>
            </Card>
          ) : latestResults.length > 0 ? (
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader className="px-5 pt-5 pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-white">
                    Latest Test Results
                  </CardTitle>
                  {latestRun && (
                    <Badge className="text-xs bg-teal-600/20 text-teal-400 border border-teal-600/30">
                      Just now
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                {/* Table header */}
                <div className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 mb-2 px-1">
                  <p className="text-xs text-slate-500 font-medium">Provider</p>
                  <p className="text-xs text-slate-500 font-medium text-center">
                    Inbox %
                  </p>
                  <p className="text-xs text-slate-500 font-medium text-center">
                    Spam %
                  </p>
                  <p className="text-xs text-slate-500 font-medium text-center">
                    Missing %
                  </p>
                </div>
                <div className="space-y-2">
                  {PROVIDERS.map((provider) => {
                    const result = latestResults.find(
                      (r) => r.provider === provider.id
                    );
                    if (!result) return null;
                    const inbox = parseFloat(result.inboxRate);
                    const spam = parseFloat(result.spamRate);
                    const missing = parseFloat(result.missingRate);
                    return (
                      <div
                        key={provider.id}
                        className="grid grid-cols-[1fr_1fr_1fr_1fr] gap-2 items-center bg-slate-800/40 rounded-lg px-3 py-2"
                      >
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-md bg-slate-700 flex items-center justify-center text-xs font-bold text-white">
                            {provider.icon}
                          </div>
                          <span className="text-sm text-slate-200">
                            {provider.name}
                          </span>
                        </div>
                        <RateCell value={inbox} type="inbox" />
                        <RateCell value={spam} type="spam" />
                        <RateCell value={missing} type="missing" />
                      </div>
                    );
                  })}
                </div>
                {/* Legend */}
                <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" /> Good
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-yellow-500" /> Warning
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-red-500" /> Poor
                  </span>
                </div>
              </CardContent>
            </Card>
          ) : null}

          {/* Spam recommendations */}
          {hasSpamIssue && (
            <Card className="bg-slate-900 border-slate-800 border-l-4 border-l-red-500">
              <CardHeader className="px-5 pt-5 pb-3">
                <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-400" />
                  Spam Recommendations
                </CardTitle>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <p className="text-xs text-slate-400 mb-3">
                  Your spam rate exceeds 5% for one or more providers. Take
                  these steps to improve inbox placement:
                </p>
                <ul className="space-y-2">
                  {spamTips.map((tip, i) => (
                    <li key={i} className="flex items-start gap-2 text-sm text-slate-300">
                      <span className="text-teal-400 mt-0.5 flex-shrink-0">→</span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {/* Test History Table */}
          {runs.length > 0 && (
            <Card className="bg-slate-900 border-slate-800">
              <CardHeader className="px-5 pt-5 pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold text-white">
                    Test History
                  </CardTitle>
                  <button
                    onClick={() => void fetchTests()}
                    className="flex items-center gap-1 text-xs text-slate-500 hover:text-slate-300 transition-colors"
                  >
                    <RefreshCw className="h-3 w-3" />
                    Refresh
                  </button>
                </div>
              </CardHeader>
              <CardContent className="px-5 pb-5">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-slate-800">
                        <th className="text-left py-2 pr-4 text-xs font-medium text-slate-500">
                          Run
                        </th>
                        {PROVIDERS.map((p) => (
                          <th
                            key={p.id}
                            className="text-center py-2 px-2 text-xs font-medium text-slate-500"
                          >
                            {p.name}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {runs.slice(0, 10).map((run, idx) => {
                        const avgInbox =
                          run.results.reduce(
                            (s, r) => s + parseFloat(r.inboxRate),
                            0
                          ) / run.results.length;
                        return (
                          <tr
                            key={run.messageId}
                            className="border-b border-slate-800/50 hover:bg-slate-800/30"
                          >
                            <td className="py-2.5 pr-4 text-xs text-slate-400 whitespace-nowrap">
                              {idx === 0 ? (
                                <span className="text-teal-400 font-medium">
                                  Latest
                                </span>
                              ) : (
                                timeAgo(run.testedAt)
                              )}
                            </td>
                            {PROVIDERS.map((p) => {
                              const r = run.results.find(
                                (x) => x.provider === p.id
                              );
                              if (!r) return <td key={p.id} className="px-2 py-2.5 text-center text-xs text-slate-600">—</td>;
                              const inbox = parseFloat(r.inboxRate);
                              return (
                                <td key={p.id} className="px-2 py-2.5 text-center">
                                  <span
                                    className={`text-xs font-bold ${rateColor(inbox, "inbox")}`}
                                  >
                                    {inbox.toFixed(0)}%
                                  </span>
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Empty state */}
          {!loading && tests.length === 0 && !latestRun && (
            <Card className="bg-slate-900 border-slate-800 border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <FlaskConical className="h-10 w-10 text-slate-600 mb-3" />
                <h3 className="text-sm font-medium text-white mb-1">
                  No tests run yet
                </h3>
                <p className="text-xs text-slate-500">
                  Run your first inbox placement test to see results.
                </p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
