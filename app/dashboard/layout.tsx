"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import {
  LayoutDashboard,
  Users,
  Receipt,
  Router,
  Radio,
  Settings,
  LogOut,
  Building2,
  MapPin,
  UserCircle2,
  Shield,
  MessageCircle,
} from "lucide-react";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const token = localStorage.getItem("rms_token");
    const savedUser = localStorage.getItem("rms_user");
    if (!token || !savedUser) {
      router.push("/login");
    } else {
      setUser(JSON.parse(savedUser));
    }
  }, [router, pathname]);

  const handleLogout = () => {
    localStorage.removeItem("rms_token");
    localStorage.removeItem("rms_user");
    router.push("/login");
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        Verifying session...
      </div>
    );
  }

  const navItems = [
    { href: "/dashboard", label: "Overview & Logs", icon: LayoutDashboard },
    { href: "/dashboard/subscribers", label: "Subscribers & Apps", icon: Users },
    { href: "/dashboard/billing", label: "Billing & Proofs", icon: Receipt },
    { href: "/dashboard/network", label: "MikroTik & PON", icon: Router },
    { href: "/dashboard/olt", label: "OLT Monitor", icon: Radio },
    { href: "/dashboard/map", label: "Coverage Map", icon: MapPin },
    { href: "/dashboard/network-telemetry", label: "Network Telemetry", icon: Router },
    { href: "/dashboard/settings", label: "Branches & Plans", icon: Settings },
    { href: "/dashboard/profile", label: "My Profile", icon: UserCircle2 },
    ...(user.role === "SUPER_ADMIN"
      ? [
          { href: "/dashboard/tenants", label: "SaaS Tenants", icon: Building2 },
          { href: "/dashboard/vpn-orders", label: "VPN Orders", icon: Shield },
          { href: "/dashboard/support-chat", label: "Support Chat", icon: MessageCircle },
        ]
      : []),
  ];

  const initials = (user.name || "U")
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-6">
          <div className="flex flex-wrap gap-2">
            {navItems.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                    active
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
                  }`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-3 self-start md:self-auto">
            <Link
              href="/dashboard/profile"
              title="Open My Profile"
              className="flex items-center gap-2.5 group"
            >
              <div className="text-right">
                <p className="text-xs font-bold text-white group-hover:text-emerald-400 transition">
                  {user.tenant?.companyName || user.name}
                </p>
                <p className="text-[10px] text-emerald-400 uppercase">
                  {user.role} • {user.tenant?.planTier || "STARTER"}
                </p>
              </div>
              {user.avatarUrl ? (
                <img
                  src={user.avatarUrl}
                  alt={user.name || "Avatar"}
                  className="w-9 h-9 rounded-full object-cover border border-emerald-500/60"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-400 flex items-center justify-center text-xs font-bold">
                  {initials}
                </div>
              )}
            </Link>

            <button
              onClick={handleLogout}
              title="Sign Out"
              className="p-2 rounded-xl bg-slate-900 hover:bg-rose-500/20 hover:text-rose-400 border border-slate-800 text-slate-400 transition"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>

        {children}
      </div>
    </div>
  );
}
