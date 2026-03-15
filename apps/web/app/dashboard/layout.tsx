import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { SidebarLogo, SidebarNav } from "@/components/dashboard/sidebar";
import { DashboardHeader } from "@/components/dashboard/header";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

// We pass title via a static default; individual pages can override via
// their own <head> / Server Component title slot.
export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="flex h-screen bg-[#111827] overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-[#0f172a] border-r border-slate-800 flex-shrink-0">
        <SidebarLogo />
        <div className="flex-1 py-4 overflow-y-auto">
          <SidebarNav />
        </div>
        {/* Sidebar footer */}
        <div className="px-4 py-3 border-t border-slate-800">
          <p className="text-xs text-slate-500 truncate">
            {session.user.email}
          </p>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <DashboardHeader
          title="DeliverKit"
          user={{
            name: session.user.name,
            email: session.user.email,
          }}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">
          {children}
        </main>
      </div>
    </div>
  );
}
