"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [hasAdmin, setHasAdmin] = useState<boolean | null>(null);
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    apiFetch("/api/auth/has-admin").then((d) => setHasAdmin(d.hasAdmin));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const endpoint = hasAdmin ? "/api/auth/login" : "/api/auth/setup-admin";
    const res = await apiFetch(endpoint, {
      method: "POST",
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (res.token) {
      localStorage.setItem("mcfg_token", res.token);
      localStorage.setItem("mcfg_user", JSON.stringify(res.user));
      router.push("/dashboard");
    } else {
      setError(res.error || "Authentication failed");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-16">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
          <div className="w-11 h-11 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-4">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-white">
            {hasAdmin === false ? "Create Full Admin Account" : "Admin Workspace Sign In"}
          </h1>
          <p className="text-slate-400 text-xs mt-1 mb-6">
            {hasAdmin === false
              ? "Initial system setup: Gumawa ng unang Full Admin account."
              : "Mag-sign in gamit ang iyong Admin o Branch Staff account."}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {hasAdmin === false && (
              <input
                required
                placeholder="Full Name (e.g. Howard Ramos)"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            )}
            <input
              required
              type="email"
              placeholder="Email Address"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
            />
            <button
              disabled={loading}
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm"
            >
              {loading
                ? "Please wait..."
                : hasAdmin === false
                ? "Create Admin & Enter Dashboard"
                : "Sign In"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}