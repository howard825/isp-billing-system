"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Search,
  ShieldCheck,
  Users,
  CreditCard,
  Router,
  MapPin,
  Bell,
  Smartphone,
  Check,
  ArrowRight,
} from "lucide-react";

export default function LandingPage() {
  const [accountNo, setAccountNo] = useState("");
  const router = useRouter();

  const handleQuickCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNo.trim()) return;
    router.push(`/portal?acct=${encodeURIComponent(accountNo.trim())}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 pt-16 pb-20 text-center">
        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-6">
          <ShieldCheck className="w-4 h-4" />
          Billing and network operations in one place
        </div>
        <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight">
          Network Made <span className="text-emerald-400">Simple.</span>
        </h1>
        <p className="text-slate-400 text-lg max-w-2xl mx-auto mt-5">
          Manage subscribers, monthly bills, payments, branches, and MikroTik
          connections from one secure workspace—on desktop or mobile.
        </p>

        {/* Quick Bill Check Bar */}
        <form
          onSubmit={handleQuickCheck}
          className="max-w-lg mx-auto mt-8 flex flex-col sm:flex-row gap-2.5"
        >
          <input
            type="text"
            placeholder="Enter Account Number (e.g. RMS-0001)"
            value={accountNo}
            onChange={(e) => setAccountNo(e.target.value)}
            className="flex-1 px-4 py-3.5 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <button
            type="submit"
            className="px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold transition flex items-center justify-center gap-2"
          >
            <Search className="w-4 h-4" />
            Check Due
          </button>
        </form>

        <div className="flex flex-wrap justify-center gap-4 mt-6 text-sm">
          <Link
            href="/apply"
            className="px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-medium inline-flex items-center gap-2"
          >
            Apply for Internet Connection <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            href="/login"
            className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-slate-500 text-slate-300 font-medium"
          >
            Admin / Staff Sign In
          </Link>
        </div>
      </section>

      {/* Core Feature Modules */}
      <section className="max-w-7xl mx-auto px-4 py-14 border-t border-slate-900">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white">
            One Connected Workspace
          </h2>
          <p className="text-slate-400 text-sm mt-2">
            Everything needed for daily ISP operations
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              icon: CreditCard,
              title: "Billing & Payments",
              items: [
                "Monthly bills & Statement of Account (SOA)",
                "One-time charges (Installation fees) & Advance payments",
                "GCash/Maya QR payment details & receipt proof approval",
                "Branch income & expense tracking",
              ],
            },
            {
              icon: Users,
              title: "Subscribers & Client Portal",
              items: [
                "PPPoE / IPoE subscriber management + Palayaw search",
                "Self-service Client Portal for balance & payment upload",
                "Online applicant review with map pin coordinates",
                "Built-in subscriber support ticketing",
              ],
            },
            {
              icon: Router,
              title: "MikroTik & Network Ops",
              items: [
                "Real-time RouterOS API status & live interface traffic",
                "Auto-sync PPPoE secrets & instant overdue cut-off",
                "Router client backup & restore tools",
                "Web Proxy payment reminder support",
              ],
            },
            {
              icon: MapPin,
              title: "Inventory & PON Coverage",
              items: [
                "Track ONUs, drop cables, and NAP boxes per branch",
                "PON network port utilization (OLT, Splitters, NAP)",
                "Subscriber GPS coordinates & coverage mapping",
              ],
            },
            {
              icon: ShieldCheck,
              title: "Multi-Branch & RBAC",
              items: [
                "Strict branch data separation (clients, plans, revenue)",
                "Full Admin vs. Branch Admin & Collector permissions",
                "Complete system activity & audit logs",
              ],
            },
            {
              icon: Bell,
              title: "SMS & Telegram Alerts",
              items: [
                "Automated Telegram alerts on every payment submission",
                "Configurable SMS Gateway & due-date reminders (1–30 days)",
                "Mobile-ready PWA for Admin, Collectors & Clients",
              ],
            },
          ].map((mod, idx) => (
            <div
              key={idx}
              className="p-6 rounded-2xl bg-slate-900/70 border border-slate-800 space-y-4"
            >
              <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                <mod.icon className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-white">{mod.title}</h3>
              <ul className="space-y-2 text-sm text-slate-400">
                {mod.items.map((item, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Pricing Tiers Section (RMS Replica) */}
      <section className="max-w-7xl mx-auto px-4 py-16 border-t border-slate-900">
        <div className="text-center mb-12">
          <h2 className="text-3xl font-bold text-white">Simple Monthly Pricing</h2>
          <p className="text-slate-400 text-sm mt-2">
            Choose the subscriber and MikroTik capacity that fits your ISP
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            { name: "Starter", price: "₱200", subs: "100 subscribers", routers: "1 MikroTik" },
            { name: "Basic", price: "₱500", subs: "500 subscribers", routers: "3 MikroTik" },
            { name: "Business", price: "₱1,200", subs: "1,000 subscribers", routers: "5 MikroTik", popular: true },
            { name: "Pro", price: "₱2,300", subs: "2,000 subscribers", routers: "8 MikroTik" },
            { name: "Enterprise", price: "₱3,000", subs: "5,000 subscribers", routers: "10 MikroTik" },
          ].map((tier) => (
            <div
              key={tier.name}
              className={`p-5 rounded-2xl border flex flex-col justify-between ${
                tier.popular
                  ? "bg-slate-900 border-emerald-500 shadow-lg shadow-emerald-500/10"
                  : "bg-slate-900/50 border-slate-800"
              }`}
            >
              <div>
                {tier.popular && (
                  <span className="text-[10px] uppercase tracking-wider font-bold px-2.5 py-0.5 rounded-full bg-emerald-500 text-slate-950">
                    Popular
                  </span>
                )}
                <h3 className="text-lg font-bold text-white mt-2">{tier.name}</h3>
                <p className="text-2xl font-extrabold text-emerald-400 mt-2">
                  {tier.price}
                  <span className="text-xs font-normal text-slate-400"> /mo</span>
                </p>
                <div className="mt-4 space-y-2 text-xs text-slate-300 border-t border-slate-800 pt-4">
                  <p>• {tier.subs} limit</p>
                  <p>• {tier.routers} routers</p>
                  <p>• Full Client Portal & Billing</p>
                </div>
              </div>
              <Link
                href="/login"
                className="mt-6 w-full py-2 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-center text-xs font-semibold transition"
              >
                Choose {tier.name}
              </Link>
            </div>
          ))}
        </div>
      </section>

      {/* CONTACT US SECTION */}
      <section id="contact" className="max-w-7xl mx-auto px-4 pb-16 pt-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6 md:p-8">
          <div className="text-center mb-6">
            <h2 className="text-xl font-bold text-white">Contact Us</h2>
            <p className="text-xs text-slate-400 mt-1">
              May tanong tungkol sa billing, partnership, o technical support? Makipag-ugnayan sa tamang team.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <a
              href="mailto:billing@swifftnet.site"
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 transition group"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                Billing
              </p>
              <p className="text-sm font-semibold text-white group-hover:text-emerald-300 break-all">
                billing@swifftnet.site
              </p>
            </a>

            <a
              href="mailto:management@swifftnet.site"
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 transition group"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                Management
              </p>
              <p className="text-sm font-semibold text-white group-hover:text-emerald-300 break-all">
                management@swifftnet.site
              </p>
            </a>

            <a
              href="mailto:support@swifftnet.site"
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 transition group"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                Support
              </p>
              <p className="text-sm font-semibold text-white group-hover:text-emerald-300 break-all">
                support@swifftnet.site
              </p>
            </a>

            <a
              href="mailto:dev@swifftnet.site"
              className="p-4 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 transition group"
            >
              <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-400 mb-1">
                Dev
              </p>
              <p className="text-sm font-semibold text-white group-hover:text-emerald-300 break-all">
                dev@swifftnet.site
              </p>
            </a>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-900 py-8 mt-10">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 RMS Billing • Powered by RMS Internet Solution. All rights reserved.</p>
          <div className="flex items-center gap-5">
            <Link href="/apply" className="hover:text-slate-300">Apply for Service</Link>
            <Link href="/portal" className="hover:text-slate-300">Client Portal</Link>
            <Link href="/privacy" className="text-emerald-400 hover:underline">Privacy Policy</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}