"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Wifi, LayoutDashboard, Shield, KeyRound, Settings } from "lucide-react";
import { API_URL } from "@/lib/api";

export default function Navbar() {
  const pathname = usePathname();
  const [online, setOnline] = useState<boolean | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((r) => r.json())
      .then((d) => setOnline(d.status === "OK"))
      .catch(() => setOnline(false));
  }, []);

  // Re-check role kapag nagpalit ng page (para mag-update agad after login/logout)
  useEffect(() => {
    const token =
      localStorage.getItem("pisowifi_admin_token") ||
      localStorage.getItem("token") ||
      localStorage.getItem("rms_vpn_token");

    if (!token) {
      setUserRole(null);
      return;
    }

    try {
      const payload = JSON.parse(atob(token.split(".")[1]));
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        setUserRole(null);
        return;
      }
      setUserRole(String(payload.role || "ADMIN").toUpperCase());
    } catch {
      setUserRole(null);
    }
  }, [pathname]);

  const isAdmin =
  userRole === "ADMIN" ||
  userRole === "FULL_ADMIN" ||
  userRole === "SUPER_ADMIN" ||
  userRole === "SUPERADMIN";
  const isSuperAdmin =
    userRole === "SUPER_ADMIN" ||
    userRole === "SUPERADMIN";

  return (
    <nav className="border-b border-slate-800 bg-slate-900/90 backdrop-blur sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Wifi className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-white">
            RMS <span className="text-emerald-400">BILLING</span>
          </span>
        </Link>

        <div className="hidden lg:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${
              online === true
                ? "bg-emerald-400 animate-pulse"
                : online === false
                ? "bg-rose-500"
                : "bg-amber-400"
            }`}
          />
          <span className="text-slate-300">
            Local Server: {online === true ? "Connected" : online === false ? "Offline" : "Checking..."}
          </span>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto">
          <Link
            href="/"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium shrink-0 ${
              pathname === "/" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Home
          </Link>
          <Link
            href="/apply"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium shrink-0 ${
              pathname === "/apply" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
            }`}
          >
            Apply Now
          </Link>
          <Link
            href="/vpn"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 shrink-0 ${
              pathname.startsWith("/vpn")
                ? "bg-emerald-600 text-white"
                : "text-emerald-400 hover:bg-slate-800 hover:text-emerald-300"
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            Remote VPN
          </Link>
          <Link
            href="/wifi"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 shrink-0 ${
              pathname === "/wifi"
                ? "bg-emerald-600 text-white"
                : "text-emerald-400 hover:bg-slate-800 hover:text-emerald-300"
            }`}
          >
            <Wifi className="w-3.5 h-3.5" />
            PisoWiFi
          </Link>
          <Link
            href="/portal"
            className={`px-3 py-1.5 rounded-lg text-sm font-medium shrink-0 ${
              pathname === "/portal" ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-slate-800"
            }`}
          >
            Client Portal
          </Link>

          {/* Visible lang kapag Admin o Super Admin */}
          {isAdmin && (
            <Link
              href="/wifi/admin"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 shrink-0 ${
                pathname.startsWith("/wifi/admin")
                  ? "bg-blue-600 text-white"
                  : "bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
            >
              <Settings className="w-3.5 h-3.5" />
              PisoWiFi Admin
            </Link>
          )}

          {/* Visible lang kapag Super Admin */}
          {isSuperAdmin && (
            <Link
              href="/wifi/superadmin"
              className={`px-3 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 shrink-0 border ${
                pathname.startsWith("/wifi/superadmin")
                  ? "bg-amber-500 text-slate-950 border-amber-400"
                  : "bg-amber-500/10 text-amber-300 border-amber-500/30 hover:bg-amber-500/20"
              }`}
            >
              <KeyRound className="w-3.5 h-3.5" />
              Licenses
            </Link>
          )}

          <Link
            href="/dashboard"
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 shrink-0 ${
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