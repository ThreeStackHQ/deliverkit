import { auth } from "@/auth";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  return (
    <div className="min-h-screen bg-gray-950 p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-white mb-1">Dashboard</h1>
        <p className="text-gray-400">
          Welcome, {session.user.name ?? session.user.email}
        </p>
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-1">Domains Monitored</h3>
            <p className="text-2xl font-bold text-white">0</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-1">Health Score</h3>
            <p className="text-2xl font-bold text-white">—</p>
          </div>
          <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
            <h3 className="text-sm font-medium text-gray-400 mb-1">Blacklist Hits</h3>
            <p className="text-2xl font-bold text-white">0</p>
          </div>
        </div>
      </div>
    </div>
  );
}
