import type { Metadata } from "next";
import Link from "next/link";
import {
  Globe,
  Shield,
  FlaskConical,
  CheckCircle,
  Mail,
  ArrowRight,
  Star,
} from "lucide-react";

export const metadata: Metadata = {
  title: "DeliverKit — Email Deliverability Monitoring",
  description:
    "Monitor blacklists, DNS health, and inbox placement for your email domains. Real-time alerts, SPF/DKIM/DMARC checks, and inbox testing at 1/6th the price of GlockApps.",
  keywords: [
    "email deliverability",
    "blacklist monitor",
    "SPF DKIM DMARC check",
    "inbox placement testing",
    "email monitoring",
  ],
  openGraph: {
    title: "DeliverKit — Email Deliverability Monitoring",
    description:
      "Monitor blacklists, DNS health, and inbox placement. Affordable, developer-friendly email deliverability monitoring.",
    type: "website",
    url: "https://deliverkit.io",
    siteName: "DeliverKit",
  },
  twitter: {
    card: "summary_large_image",
    title: "DeliverKit — Email Deliverability Monitoring",
    description:
      "Stop flying blind on email deliverability. Monitor blacklists, DNS, and inbox placement — from $9/mo.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

const steps = [
  {
    n: "01",
    title: "Add your domain",
    desc: "Enter your domain name. We start monitoring immediately — no DNS changes required.",
  },
  {
    n: "02",
    title: "We check everything",
    desc: "SPF, DKIM, DMARC, MX records, and 100+ blacklists. Automated checks every hour on Pro.",
  },
  {
    n: "03",
    title: "Get instant alerts",
    desc: "When something breaks or you get blacklisted, you&apos;ll know right away via email.",
  },
];

const features = [
  {
    icon: Globe,
    title: "Blacklist Monitor",
    desc: "Check 100+ DNS blacklists continuously. Get instantly notified when your IP or domain gets listed, with direct links to delisting pages.",
  },
  {
    icon: Shield,
    title: "DNS Health Checks",
    desc: "Validate SPF, DKIM, DMARC, and MX records on every check. See exactly what's failing and get specific fix instructions.",
  },
  {
    icon: FlaskConical,
    title: "Inbox Placement Testing",
    desc: "See where your emails actually land — inbox, spam, or missing — across Gmail, Outlook, Yahoo, and iCloud. (Pro)",
  },
];

const pricing = [
  {
    name: "Free",
    price: "$0",
    period: "",
    desc: "For individuals & solo senders",
    features: [
      "1 domain",
      "24h check frequency",
      "Email alerts",
      "SPF / DKIM / DMARC checks",
      "Basic blacklist monitoring",
    ],
    cta: "Start Free",
    ctaHref: "/signup",
    highlighted: false,
  },
  {
    name: "Pro",
    price: "$9",
    period: "/mo",
    desc: "For growing businesses",
    features: [
      "10 domains",
      "6h check frequency",
      "Email + Slack alerts",
      "Inbox placement testing",
      "100+ blacklist checks",
      "Priority support",
    ],
    cta: "Start Pro",
    ctaHref: "/signup?plan=pro",
    highlighted: true,
  },
  {
    name: "Agency",
    price: "$29",
    period: "/mo",
    desc: "For agencies & teams",
    features: [
      "Unlimited domains",
      "1h check frequency",
      "All Pro features",
      "White-label reports",
      "API access",
      "Dedicated support",
    ],
    cta: "Start Agency",
    ctaHref: "/signup?plan=agency",
    highlighted: false,
  },
];

const testimonials = [
  {
    quote:
      "DeliverKit caught a blacklisting within 20 minutes. Without it, we would have lost days of email revenue.",
    author: "Sara M.",
    role: "Email Marketing Lead",
  },
  {
    quote:
      "Finally an affordable alternative to GlockApps. We pay $9/mo and get everything we need.",
    author: "James K.",
    role: "CTO, B2B SaaS",
  },
  {
    quote:
      "The DNS fix recommendations are incredibly helpful. Saved our deliverability without needing to hire a consultant.",
    author: "Priya R.",
    role: "Founder",
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#0f172a] text-slate-100">
      {/* ── Sticky Nav ── */}
      <header className="sticky top-0 z-50 border-b border-slate-800 bg-[#0f172a]/95 backdrop-blur-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-teal-600 flex items-center justify-center">
              <Mail className="h-4 w-4 text-white" />
            </div>
            <span className="text-white font-bold text-lg tracking-tight">
              DeliverKit
            </span>
          </Link>

          {/* Nav links */}
          <nav className="hidden md:flex items-center gap-6 text-sm text-slate-400">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              How it works
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              Features
            </a>
            <a href="#pricing" className="hover:text-white transition-colors">
              Pricing
            </a>
          </nav>

          {/* CTAs */}
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm text-slate-400 hover:text-white transition-colors hidden sm:block"
            >
              Sign In
            </Link>
            <Link
              href="/signup"
              className="bg-teal-600 hover:bg-teal-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Start Free
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ── */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 bg-teal-600/10 border border-teal-600/30 text-teal-400 text-xs font-medium px-3 py-1.5 rounded-full mb-6">
          <Star className="h-3.5 w-3.5" />
          1/6th the price of GlockApps
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold text-white leading-tight mb-6">
          Your emails get blacklisted.
          <br className="hidden sm:block" />
          <span className="text-slate-400">You never know.</span>
          <br />
          <span className="text-teal-400">DeliverKit changes that.</span>
        </h1>
        <p className="text-lg text-slate-400 max-w-2xl mx-auto mb-8">
          Real-time blacklist monitoring, DNS health checks, and inbox
          placement testing — so you fix deliverability issues before they
          cost you revenue.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/signup"
            className="inline-flex items-center justify-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-6 py-3 rounded-xl text-base transition-colors"
          >
            Start Free
            <ArrowRight className="h-4 w-4" />
          </Link>
          <a
            href="#how-it-works"
            className="inline-flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-6 py-3 rounded-xl text-base transition-colors border border-slate-700"
          >
            See how it works
          </a>
        </div>

        {/* Stats bar */}
        <div className="mt-14 grid grid-cols-3 gap-4 max-w-lg mx-auto">
          {[
            { value: "100+", label: "Blacklists Checked" },
            { value: "<1hr", label: "Alert Time (Pro)" },
            { value: "99.9%", label: "Uptime" },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-2xl font-bold text-teal-400">{s.value}</p>
              <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ── */}
      <section id="how-it-works" className="bg-[#111827] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">
              How it works
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Get started in 2 minutes. No DNS changes, no code, no credit card
              required.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {steps.map((step) => (
              <div
                key={step.n}
                className="relative p-6 bg-slate-900 rounded-2xl border border-slate-800"
              >
                <div className="text-4xl font-black text-slate-800 mb-3">
                  {step.n}
                </div>
                <h3 className="text-base font-semibold text-white mb-2">
                  {step.title}
                </h3>
                <p className="text-sm text-slate-400">{step.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Features ── */}
      <section id="features" className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">
              Everything you need
            </h2>
            <p className="text-slate-400 max-w-xl mx-auto">
              Stop flying blind. Know your email deliverability status at all
              times.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {features.map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="p-6 bg-slate-900 border border-slate-800 rounded-2xl hover:border-teal-600/40 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-teal-600/10 border border-teal-600/20 flex items-center justify-center mb-4">
                    <Icon className="h-5 w-5 text-teal-400" />
                  </div>
                  <h3 className="text-base font-semibold text-white mb-2">
                    {f.title}
                  </h3>
                  <p className="text-sm text-slate-400">{f.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Social proof badge */}
          <div className="mt-10 flex justify-center">
            <div className="inline-flex items-center gap-3 bg-teal-600/10 border border-teal-600/20 rounded-2xl px-6 py-4">
              <CheckCircle className="h-5 w-5 text-teal-400 flex-shrink-0" />
              <p className="text-sm text-slate-300">
                <span className="font-semibold text-white">
                  1/6th the price of GlockApps.
                </span>{" "}
                Same reliability. Better developer experience.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Pricing ── */}
      <section id="pricing" className="bg-[#111827] py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">
              Simple pricing
            </h2>
            <p className="text-slate-400">
              No hidden fees. Cancel anytime.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-4xl mx-auto">
            {pricing.map((plan) => (
              <div
                key={plan.name}
                className={`relative p-6 rounded-2xl border flex flex-col ${
                  plan.highlighted
                    ? "bg-teal-600/10 border-teal-500/50 shadow-lg shadow-teal-900/30"
                    : "bg-slate-900 border-slate-800"
                }`}
              >
                {plan.highlighted && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <span className="bg-teal-600 text-white text-xs font-semibold px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                <div className="mb-4">
                  <h3
                    className={`text-base font-semibold mb-1 ${plan.highlighted ? "text-teal-300" : "text-white"}`}
                  >
                    {plan.name}
                  </h3>
                  <p className="text-xs text-slate-500 mb-3">{plan.desc}</p>
                  <div className="flex items-baseline gap-1">
                    <span className="text-3xl font-black text-white">
                      {plan.price}
                    </span>
                    {plan.period && (
                      <span className="text-slate-400 text-sm">
                        {plan.period}
                      </span>
                    )}
                  </div>
                </div>
                <ul className="space-y-2 mb-6 flex-1">
                  {plan.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <CheckCircle className="h-4 w-4 text-teal-400 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-300">{f}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={plan.ctaHref}
                  className={`inline-flex items-center justify-center w-full py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                    plan.highlighted
                      ? "bg-teal-600 hover:bg-teal-700 text-white"
                      : "bg-slate-800 hover:bg-slate-700 text-white border border-slate-700"
                  }`}
                >
                  {plan.cta}
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Testimonials ── */}
      <section className="py-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-white mb-3">
              Trusted by email teams
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {testimonials.map((t, i) => (
              <div
                key={i}
                className="p-6 bg-slate-900 border border-slate-800 rounded-2xl"
              >
                <div className="flex mb-3">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className="h-4 w-4 text-teal-400 fill-teal-400"
                    />
                  ))}
                </div>
                <p className="text-sm text-slate-300 mb-4 italic">
                  &ldquo;{t.quote}&rdquo;
                </p>
                <div>
                  <p className="text-sm font-semibold text-white">
                    {t.author}
                  </p>
                  <p className="text-xs text-slate-500">{t.role}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="bg-gradient-to-br from-teal-900/30 via-[#0f172a] to-slate-900/30 border-t border-teal-900/30 py-16">
        <div className="max-w-2xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">
            Start monitoring today — free
          </h2>
          <p className="text-slate-400 mb-8">
            Add your first domain in 2 minutes. No credit card required.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center gap-2 bg-teal-600 hover:bg-teal-700 text-white font-semibold px-8 py-4 rounded-xl text-base transition-colors"
          >
            Start Free
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="border-t border-slate-800 py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded-lg bg-teal-600 flex items-center justify-center">
              <Mail className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-sm font-bold text-white">DeliverKit</span>
          </div>
          <div className="flex gap-6 text-sm text-slate-500">
            <Link href="/login" className="hover:text-slate-300 transition-colors">
              Login
            </Link>
            <Link href="/signup" className="hover:text-slate-300 transition-colors">
              Sign Up
            </Link>
            <a href="#pricing" className="hover:text-slate-300 transition-colors">
              Pricing
            </a>
          </div>
          <p className="text-xs text-slate-600">
            © {new Date().getFullYear()} DeliverKit. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
