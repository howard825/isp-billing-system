"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wifi, LayoutDashboard, Shield } from "lucide-react";
import { API_URL } from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const [online, setOnline] = useState<boolean | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((r) => r.json())
      .then((d) => setOnline(d.status === "OK"))
      .catch(() => setOnline(false));
  }, []);

  return (
    <nav className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Wifi className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">
            RMS <span className="text-emerald-400">BILLING</span>
          </span>
        </Link>

        <div className="hidden md:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700">
          <span
            className={`w-2 h-2 rounded-full ${
              online === true ? "bg-emerald-400 animate-pulse" : online === false ? "bg-rose-500" : "bg-amber-400"
            }`}
          />
          <span className="text-slate-300">
            Local Server: {online === true ? "Connected" : online === false ? "Offline" : "Checking..."}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              pathname === "/" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Home
          </Link>
          <Link
            href="/apply"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              pathname === "/apply" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Apply Now
          </Link>
          <Link
            href="/vpn"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
              pathname.startsWith("/vpn")
                ? "bg-emerald-600 text-white"
                : "text-emerald-400 hover:bg-slate-800 hover:text-emerald-300"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Remote VPN
          </Link>
          <Link
            href="/portal"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium ${
              pathname === "/portal" ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Client Portal
          </Link>
          <Link
            href="/dashboard"
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 ${
              pathname.startsWith("/dashboard")
                ? "bg-blue-600 text-white"
                : "bg-slate-800 text-slate-200 hover:bg-slate-700"
            }`}
          >
            <LayoutDashboard className="w-4 h-4" />
            Admin
          </Link>
        </div>
      </div>
    </nav>
  );
}