import Link from "next/link";

export default function HomePage() {
  return (
    <main className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">DeliverKit</h1>
        <p className="text-gray-400 mb-8">
          Email deliverability monitoring for indie SaaS
        </p>
        <div className="flex gap-4 justify-center">
          <Link
            href="/login"
            className="px-6 py-3 bg-teal-600 text-white rounded-lg hover:bg-teal-700"
            style={{ backgroundColor: "#0d9488" }}
          >
            Sign In
          </Link>
          <Link
            href="/signup"
            className="px-6 py-3 border border-gray-600 text-gray-300 rounded-lg hover:border-gray-400"
          >
            Sign Up
          </Link>
        </div>
      </div>
    </main>
  );
}
