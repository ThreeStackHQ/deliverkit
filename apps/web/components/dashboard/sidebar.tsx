"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, Shield, Bell, Settings, Mail } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Overview", icon: Mail, exact: true },
  { href: "/dashboard/domains", label: "Domains", icon: Globe },
  { href: "/dashboard/checks", label: "Checks", icon: Shield },
  { href: "/dashboard/alerts", label: "Alerts", icon: Bell },
  { href: "/dashboard/settings", label: "Settings", icon: Settings },
];

interface SidebarNavProps {
  onNavigate?: () => void;
}

export function SidebarNav({ onNavigate }: SidebarNavProps) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1 px-3">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive = item.exact
          ? pathname === item.href
          : pathname.startsWith(item.href);

        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
              isActive
                ? "bg-teal-600/20 text-teal-400 border border-teal-600/30"
                : "text-slate-400 hover:text-slate-200 hover:bg-slate-800"
            )}
          >
            <Icon
              className={cn(
                "h-4 w-4 flex-shrink-0",
                isActive ? "text-teal-400" : "text-slate-400"
              )}
            />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function SidebarLogo() {
  return (
    <div className="flex items-center gap-2.5 px-6 py-5 border-b border-slate-800">
      <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center flex-shrink-0">
        <Mail className="h-4 w-4 text-white" />
      </div>
      <span className="text-white font-bold text-lg tracking-tight">
        DeliverKit
      </span>
    </div>
  );
}
