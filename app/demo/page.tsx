"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";

export default function DemoPage() {
  const router = useRouter();
  const [error, setError] = useState("");

  useEffect(() => {
    apiFetch("/api/auth/demo-session", { method: "POST" })
      .then((res) => {
        if (res.token) {
          localStorage.setItem("rms_token", res.token);
          localStorage.setItem("rms_user", JSON.stringify(res.user));
          router.replace("/dashboard");
        } else {
          setError(res.error || "Hindi mabuksan ang demo workspace.");
        }
      })
      .catch(() => setError("Server unreachable. Pakisubukan ulit."));
  }, [router]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 max-w-sm w-full text-center space-y-3">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <h1 className="text-lg font-bold text-white">Launching Live Demo...</h1>
        <p className="text-xs text-slate-400">
          Inihahanda ang Demo Fiber Net workspace (dummy data, no login required).
        </p>
        {error && <p className="text-xs text-rose-400 pt-2">{error}</p>}
      </div>
    </div>
  );
}