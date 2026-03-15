"use client";

import { useState } from "react";
import { signOut } from "next-auth/react";
import { Menu, ChevronDown, LogOut, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { SidebarLogo, SidebarNav } from "./sidebar";

interface DashboardHeaderProps {
  title: string;
  user: {
    name?: string | null;
    email?: string | null;
  };
}

export function DashboardHeader({ title, user }: DashboardHeaderProps) {
  const [sheetOpen, setSheetOpen] = useState(false);

  const initials = user.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : (user.email?.[0] ?? "U").toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b border-slate-800 bg-[#111827] px-4 sm:px-6">
      {/* Mobile hamburger */}
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden text-slate-400 hover:text-white hover:bg-slate-800 -ml-2"
          >
            <Menu className="h-5 w-5" />
            <span className="sr-only">Toggle sidebar</span>
          </Button>
        </SheetTrigger>
        <SheetContent
          side="left"
          className="w-64 p-0 bg-[#0f172a] border-slate-800"
        >
          <SidebarLogo />
          <div className="py-4">
            <SidebarNav onNavigate={() => setSheetOpen(false)} />
          </div>
        </SheetContent>
      </Sheet>

      {/* Page title */}
      <h1 className="flex-1 text-base font-semibold text-white truncate">
        {title}
      </h1>

      {/* User menu */}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            className="flex items-center gap-2 text-slate-300 hover:text-white hover:bg-slate-800 h-9 px-3"
          >
            <div className="w-7 h-7 rounded-full bg-teal-600 flex items-center justify-center text-xs font-semibold text-white flex-shrink-0">
              {initials}
            </div>
            <span className="hidden sm:block text-sm max-w-[140px] truncate">
              {user.name ?? user.email}
            </span>
            <ChevronDown className="h-3.5 w-3.5 opacity-60" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="w-56 bg-slate-900 border-slate-700 text-slate-200"
        >
          <div className="px-3 py-2">
            {user.name && (
              <p className="text-sm font-medium text-white">{user.name}</p>
            )}
            <p className="text-xs text-slate-400 truncate">{user.email}</p>
          </div>
          <DropdownMenuSeparator className="bg-slate-700" />
          <DropdownMenuItem
            className="text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer gap-2"
            onClick={() => void signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
