"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Bell,
  AlertTriangle,
  Globe,
  CheckCircle,
  XCircle,
  Loader2,
  ChevronDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface Domain {
  id: string;
  domain: string;
  alertPreference: string;
  spfStatus: string;
  dkimStatus: string;
  dmarcStatus: string;
  blacklistStatus: string;
  healthScore: number;
  lastCheckedAt: string | null;
}

interface AlertEntry {
  id: string;
  domainId: string;
  domain: string;
  alertType: string;
  severity: "critical" | "warning";
  timestamp: string;
  status: "active" | "resolved";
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

// Derive mock alerts from domain statuses
function deriveAlerts(domains: Domain[]): AlertEntry[] {
  const alerts: AlertEntry[] = [];
  for (const d of domains) {
    if (d.spfStatus === "fail") {
      alerts.push({
        id: `${d.id}-spf`,
        domainId: d.id,
        domain: d.domain,
        alertType: "SPF Check Failed",
        severity: "critical",
        timestamp: d.lastCheckedAt ?? new Date().toISOString(),
        status: "active",
      });
    }
    if (d.dkimStatus === "fail") {
      alerts.push({
        id: `${d.id}-dkim`,
        domainId: d.id,
        domain: d.domain,
        alertType: "DKIM Check Failed",
        severity: "critical",
        timestamp: d.lastCheckedAt ?? new Date().toISOString(),
        status: "active",
      });
    }
    if (d.dmarcStatus === "fail") {
      alerts.push({
        id: `${d.id}-dmarc`,
        domainId: d.id,
        domain: d.domain,
        alertType: "DMARC Check Failed",
        severity: "warning",
        timestamp: d.lastCheckedAt ?? new Date().toISOString(),
        status: "active",
      });
    }
    if (d.blacklistStatus === "fail") {
      alerts.push({
        id: `${d.id}-blacklist`,
        domainId: d.id,
        domain: d.domain,
        alertType: "Blacklisted",
        severity: "critical",
        timestamp: d.lastCheckedAt ?? new Date().toISOString(),
        status: "active",
      });
    }
    if (d.spfStatus === "warning") {
      alerts.push({
        id: `${d.id}-spf-warn`,
        domainId: d.id,
        domain: d.domain,
        alertType: "SPF Warning",
        severity: "warning",
        timestamp: d.lastCheckedAt ?? new Date().toISOString(),
        status: "active",
      });
    }
  }
  return alerts;
}

const PREF_OPTIONS = [
  { value: "all", label: "All alerts" },
  { value: "critical_only", label: "Critical only" },
  { value: "none", label: "Muted" },
];

function AlertPreferenceDropdown({
  domainId,
  current,
  onChange,
}: {
  domainId: string;
  current: string;
  onChange: (pref: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const currentLabel =
    PREF_OPTIONS.find((o) => o.value === current)?.label ?? "All alerts";

  const handleSelect = async (value: string) => {
    setOpen(false);
    if (value === current) return;
    setSaving(true);
    try {
      await fetch(`/api/domains/${domainId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ alertPreference: value }),
      });
      onChange(value);
    } catch {
      // ignore
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 text-xs text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 px-2.5 py-1.5 rounded-lg transition-colors"
        disabled={saving}
      >
        {saving ? (
          <Loader2 className="h-3 w-3 animate-spin" />
        ) : (
          <Bell className="h-3 w-3" />
        )}
        {currentLabel}
        <ChevronDown className="h-3 w-3 opacity-60" />
      </button>
      {open && (
        <>
          <div
            className="fixed inset-0 z-10"
            onClick={() => setOpen(false)}
          />
          <div className="absolute right-0 top-8 z-20 bg-slate-900 border border-slate-700 rounded-lg shadow-xl min-w-[140px] overflow-hidden">
            {PREF_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => void handleSelect(opt.value)}
                className={`w-full text-left px-3 py-2 text-xs hover:bg-slate-800 transition-colors ${
                  opt.value === current
                    ? "text-teal-400 font-medium"
                    : "text-slate-300"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

export default function AlertsPage() {
  const [domains, setDomains] = useState<Domain[]>([]);
  const [loading, setLoading] = useState(true);
  const [prefs, setPrefs] = useState<Record<string, string>>({});

  const fetchDomains = useCallback(async () => {
    try {
      const res = await fetch("/api/domains");
      const json = (await res.json()) as { domains: Domain[] };
      const d = json.domains ?? [];
      setDomains(d);
      setPrefs(
        Object.fromEntries(d.map((domain) => [domain.id, domain.alertPreference]))
      );
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchDomains();
  }, [fetchDomains]);

  const alerts = deriveAlerts(domains);
  const criticalCount = alerts.filter((a) => a.severity === "critical").length;

  const updatePref = (domainId: string, pref: string) => {
    setPrefs((p) => ({ ...p, [domainId]: pref }));
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-semibold text-white">Alerts</h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Deliverability issues and notifications for your domains.
        </p>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="px-4 py-3">
            <p className="text-xs text-slate-400 mb-1">Total Alerts</p>
            <p className="text-xl font-bold text-white">{alerts.length}</p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="px-4 py-3">
            <p className="text-xs text-slate-400 mb-1">Critical</p>
            <p
              className={`text-xl font-bold ${criticalCount > 0 ? "text-red-400" : "text-slate-400"}`}
            >
              {criticalCount}
            </p>
          </CardContent>
        </Card>
        <Card className="bg-slate-900 border-slate-800">
          <CardContent className="px-4 py-3">
            <p className="text-xs text-slate-400 mb-1">Domains</p>
            <p className="text-xl font-bold text-white">{domains.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Alert feed */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-yellow-400" />
            Alert History
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="h-8 w-8 rounded-full bg-slate-800 flex-shrink-0" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-40 bg-slate-800" />
                    <Skeleton className="h-3 w-24 bg-slate-800" />
                  </div>
                  <Skeleton className="h-5 w-16 bg-slate-800 rounded" />
                </div>
              ))}
            </div>
          ) : alerts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center">
              <CheckCircle className="h-8 w-8 text-emerald-500 mb-3" />
              <p className="text-sm font-medium text-white mb-1">
                All clear!
              </p>
              <p className="text-xs text-slate-400">
                No active alerts for your domains.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {alerts.map((alert) => (
                <div
                  key={alert.id}
                  className="flex items-center gap-3 py-2.5 px-3 rounded-lg bg-slate-800/40 hover:bg-slate-800/70 transition-colors"
                >
                  {alert.severity === "critical" ? (
                    <XCircle className="h-5 w-5 text-red-400 flex-shrink-0" />
                  ) : (
                    <AlertTriangle className="h-5 w-5 text-yellow-400 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-medium text-white">
                        {alert.alertType}
                      </span>
                      <span className="text-xs text-slate-500 flex items-center gap-1">
                        <Globe className="h-3 w-3" />
                        {alert.domain}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {timeAgo(alert.timestamp)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <Badge
                      className={
                        alert.severity === "critical"
                          ? "bg-red-500/20 text-red-400 border border-red-500/30 text-xs"
                          : "bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-xs"
                      }
                    >
                      {alert.severity}
                    </Badge>
                    <Badge
                      className={
                        alert.status === "active"
                          ? "bg-orange-500/20 text-orange-400 border border-orange-500/30 text-xs"
                          : "bg-slate-700/50 text-slate-400 border border-slate-600/30 text-xs"
                      }
                    >
                      {alert.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alert Preferences per domain */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-400" />
            Alert Preferences
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          {loading ? (
            <div className="space-y-3">
              {[1, 2].map((i) => (
                <div key={i} className="flex items-center justify-between">
                  <Skeleton className="h-4 w-32 bg-slate-800" />
                  <Skeleton className="h-8 w-28 bg-slate-800 rounded-lg" />
                </div>
              ))}
            </div>
          ) : domains.length === 0 ? (
            <p className="text-sm text-slate-400">
              No domains configured yet.
            </p>
          ) : (
            <div className="space-y-2">
              {domains.map((domain) => (
                <div
                  key={domain.id}
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg hover:bg-slate-800/40 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Globe className="h-4 w-4 text-slate-500" />
                    <span className="text-sm text-slate-200">
                      {domain.domain}
                    </span>
                  </div>
                  <AlertPreferenceDropdown
                    domainId={domain.id}
                    current={prefs[domain.id] ?? "all"}
                    onChange={(pref) => updatePref(domain.id, pref)}
                  />
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
