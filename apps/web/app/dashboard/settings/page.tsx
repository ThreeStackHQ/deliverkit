import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Settings, User, CreditCard } from "lucide-react";
import Link from "next/link";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-white">Settings</h2>
        <p className="text-sm text-slate-400 mt-0.5">
          Manage your account and preferences.
        </p>
      </div>

      {/* Account info */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <User className="h-4 w-4 text-teal-400" />
            Account
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5 space-y-3">
          <div className="flex items-center justify-between py-2 border-b border-slate-800">
            <span className="text-sm text-slate-400">Name</span>
            <span className="text-sm text-white">
              {session.user.name ?? "—"}
            </span>
          </div>
          <div className="flex items-center justify-between py-2">
            <span className="text-sm text-slate-400">Email</span>
            <span className="text-sm text-white">{session.user.email}</span>
          </div>
        </CardContent>
      </Card>

      {/* Billing */}
      <Card className="bg-slate-900 border-slate-800">
        <CardHeader className="px-5 pt-5 pb-3">
          <CardTitle className="text-sm font-semibold text-white flex items-center gap-2">
            <CreditCard className="h-4 w-4 text-teal-400" />
            Billing
          </CardTitle>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <p className="text-sm text-slate-400 mb-4">
            Manage your subscription and billing details.
          </p>
          <Link
            href="/api/stripe/checkout"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          >
            <CreditCard className="h-4 w-4" />
            Manage Subscription
          </Link>
        </CardContent>
      </Card>
    </div>
  );
}
