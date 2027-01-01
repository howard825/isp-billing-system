"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function DemoBanner() {
  const [demoUser, setDemoUser] = useState<any>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("rms_user");
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed?.isDemo) setDemoUser(parsed);
    } catch {}
  }, []);

  if (!demoUser) return null;

  return (
    <div className="bg-emerald-500/15 border-b border-emerald-500/30 px-4 py-2 text-xs text-emerald-200 flex flex-wrap items-center justify-between gap-2">
      <span>
        <strong>Live Demo Mode:</strong> Gumagamit ka ng dummy data. Ang totoong MikroTik & SMS actions ay naka-simulate.
      </span>
      <div className="flex items-center gap-2">
        <Link
          href="/portal"
          target="_blank"
          className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500 text-slate-200 font-semibold transition"
        >
          Preview Portal
        </Link>
        {demoUser.demoBranchId && (
          <Link
            href={`/reminder/${demoUser.demoBranchId}`}
            target="_blank"
            className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 hover:border-emerald-500 text-slate-200 font-semibold transition"
          >
            Preview Overdue Page
          </Link>
        )}
        <Link
          href="/login"
          onClick={() => {
            localStorage.removeItem("rms_token");
            localStorage.removeItem("rms_user");
          }}
          className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold transition"
        >
          Create Live Account
        </Link>
      </div>
    </div>
  );
}