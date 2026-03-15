"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import {
  Globe,
  Plus,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Clock,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Domain {
  id: string;
  domain: string;
  spfStatus: string;
  dkimStatus: string;
  dmarcStatus: string;
  blacklistStatus: string;
  healthScore: number;
  alertPreference: string;
  lastCheckedAt: string | null;
}

function timeAgo(date: string | null): string {
  if (!date) return "Never";
  const seconds = Math.floor((Date.now() - new Date(date).getTime()) / 1000);
  if (seconds < 60) return `${seconds}s ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const statusBadge = (status: string, label: string) => {
  const cfg = {
    pass: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    fail: "bg-red-500/20 text-red-400 border-red-500/30",
    warning: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
    unknown: "bg-slate-700/50 text-slate-400 border-slate-600/30",
  }[status] ?? "bg-slate-700/50 text-slate-400 border-slate-600/30";

  return (
    <span
      key={label}
      className={`text-xs px-1.5 py-0.5 rounded font-medium border ${cfg}`}
    >
      {label}
    </span>
  );
};

const healthColor = (score: number) => {
  if (score >= 80) return "text-emerald-400";
  if (score >= 50) return "text-yellow-400";
  return "text-red-400";
};

const healthBg = (score: number) => {
  if (score >= 80) return "bg-emerald-500/20 border-emerald-500/30";
  if (score >= 50) return "bg-yellow-500/20 border-yellow-500/30";
  return "bg-red-500/20 border-red-500/30";
};

// Plan limits
const PLAN_LIMITS: Record<string, number> = {
  free: 1,
  pro: 10,
  agency: 50,
};

function DomainCardSkeleton() {
  return (
    <Card className="bg-slate-900 border-slate-800">
      <CardContent className="p-5 space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-32 bg-slate-800" />
          <Skeleton className="h-8 w-12 bg-slate-800 rounded-full" />
        </div>
        <div className="flex gap-1.5">
          <Skeleton className="h-5 w-10 bg-slate-800 rounded" />
          <Skeleton className="h-5 w-12 bg-slate-800 rounded" />
          <Skeleton className="h-5 w-14 bg-slate-800 rounded" />
          <Skeleton className="h-5 w-20 bg-slate-800 rounded" />
        </div>
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24 bg-slate-800" />
          <Skeleton className="h-8 w-24 bg-slate-800 rounded-lg" />
        </div>
      </CardContent>
    </Card>
  );
}

export default function DomainsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newDomain, setNewDomain] = useState("");
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [planTier] = useState<string>("free"); // Will come from subscription API

  const fetchDomains = useCallback(async () => {
    try {
      const res = await fetch("/api/domains");
      const json = (await res.json()) as { domains: Domain[] };
      setDomains(json.domains ?? []);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDomains();
  }, [fetchDomains]);

  const handleAddDomain = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    setAddError(null);

    try {
      const res = await fetch("/api/domains", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ domain: newDomain }),
      });
      const json = (await res.json()) as { error?: string; domain?: Domain };
      if (!res.ok) {
        setAddError(json.error ?? "Failed to add domain");
        return;
      }
      setDomains((prev) => [json.domain!, ...prev]);
      setNewDomain("");
      setDialogOpen(false);
    } catch {
      setAddError("Network error. Please try again.");
    } finally {
      setAdding(false);
    }
  };

  const planLimit = PLAN_LIMITS[planTier] ?? 1;
  const usagePct = planLimit ? Math.min(100, (domains.length / planLimit) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-semibold text-white">Domains</h2>
          <p className="text-sm text-slate-400 mt-0.5">
            Monitor your email domains for deliverability issues.
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger className="inline-flex items-center gap-1.5 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors">
            <Plus className="h-4 w-4" />
            Add Domain
          </DialogTrigger>
          <DialogContent className="bg-slate-900 border-slate-700 text-white sm:max-w-md">
            <DialogHeader>
              <DialogTitle className="text-white">Add Domain</DialogTitle>
            </DialogHeader>
            <form onSubmit={(e) => void handleAddDomain(e)} className="space-y-4 mt-2">
              <div>
                <label className="text-sm text-slate-400 mb-1.5 block">
                  Domain name
                </label>
                <input
                  type="text"
                  value={newDomain}
                  onChange={(e) => setNewDomain(e.target.value)}
                  placeholder="example.com"
                  className="w-full bg-slate-800 border border-slate-700 text-white placeholder-slate-500 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:border-teal-500 focus:ring-1 focus:ring-teal-500"
                  autoFocus
                />
                {addError && (
                  <p className="text-xs text-red-400 mt-1.5">{addError}</p>
                )}
              </div>
              <div className="flex gap-3 pt-1">
                <Button
                  type="button"
                  variant="ghost"
                  className="flex-1 text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700"
                  onClick={() => {
                    setDialogOpen(false);
                    setAddError(null);
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={adding || !newDomain.trim()}
                  className="flex-1 bg-teal-600 hover:bg-teal-700 text-white"
                >
                  {adding ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-1.5 animate-spin" />
                      Adding…
                    </>
                  ) : (
                    "Add Domain"
                  )}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Plan usage bar */}
      <Card className="bg-slate-900 border-slate-800">
        <CardContent className="px-5 py-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-slate-400">
              Domains used:{" "}
              <span className="text-white font-medium">{domains.length}</span>
              {" / "}
              <span className="text-slate-300">
                {planLimit === Infinity ? "∞" : planLimit}
              </span>
            </span>
            <Badge className="text-xs capitalize bg-teal-600/20 text-teal-400 border border-teal-600/30">
              {planTier} plan
            </Badge>
          </div>
          <Progress
            value={usagePct}
            className="h-1.5 bg-slate-800 [&>div]:bg-teal-500"
          />
          {domains.length >= planLimit && (
            <p className="text-xs text-yellow-400 mt-2">
              You&apos;ve reached your plan limit.{" "}
              <Link
                href="/dashboard/settings"
                className="underline hover:text-yellow-300"
              >
                Upgrade your plan
              </Link>
              .
            </p>
          )}
        </CardContent>
      </Card>

      {/* Domain grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <DomainCardSkeleton key={i} />
          ))}
        </div>
      ) : domains.length === 0 ? (
        <Card className="bg-slate-900 border-slate-800 border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <Globe className="h-12 w-12 text-slate-600 mb-4" />
            <h3 className="text-base font-semibold text-white mb-1">
              No domains yet
            </h3>
            <p className="text-sm text-slate-400 mb-5 max-w-xs">
              Add your first domain to start monitoring its email
              deliverability and blacklist status.
            </p>
            <Button
              className="bg-teal-600 hover:bg-teal-700 text-white gap-1.5"
              onClick={() => setDialogOpen(true)}
            >
              <Plus className="h-4 w-4" />
              Add Your First Domain
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {domains.map((domain) => (
            <Card
              key={domain.id}
              className="bg-slate-900 border-slate-800 hover:border-slate-700 transition-colors"
            >
              <CardContent className="p-5 space-y-3">
                {/* Header row */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Globe className="h-4 w-4 text-teal-400 flex-shrink-0" />
                    <span className="text-sm font-semibold text-white truncate">
                      {domain.domain}
                    </span>
                  </div>
                  {/* Health score badge */}
                  <div
                    className={`flex-shrink-0 text-lg font-bold px-2.5 py-0.5 rounded-full border ${healthBg(domain.healthScore)} ${healthColor(domain.healthScore)}`}
                  >
                    {domain.healthScore}
                  </div>
                </div>

                {/* Status mini badges */}
                <div className="flex flex-wrap gap-1.5">
                  {statusBadge(domain.spfStatus, "SPF")}
                  {statusBadge(domain.dkimStatus, "DKIM")}
                  {statusBadge(domain.dmarcStatus, "DMARC")}
                  {statusBadge(
                    domain.blacklistStatus === "fail" ? "fail" : "pass",
                    "Blacklists"
                  )}
                </div>

                {/* Footer row */}
                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    Last checked {timeAgo(domain.lastCheckedAt)}
                  </div>
                  <Link
                    href={`/dashboard/domains/${domain.id}`}
                    className="inline-flex items-center gap-1 text-xs text-teal-400 hover:text-teal-300 bg-teal-600/10 hover:bg-teal-600/20 border border-teal-600/30 px-2.5 py-1 rounded-lg transition-colors font-medium"
                  >
                    View Details
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Refresh hint */}
      {!loading && domains.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => {
              setLoading(true);
              void fetchDomains();
            }}
            className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-300 transition-colors"
          >
            <RefreshCw className="h-3 w-3" />
            Refresh
          </button>
        </div>
      )}
    </div>
  );
}
