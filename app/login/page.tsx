"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { Lock } from "lucide-react";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    companyName: "",
    name: "",
    email: "",
    password: "",
    planTier: "STARTER",
  });
  const [error, setError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setSuccessMsg("");
    const endpoint = mode === "login" ? "/api/auth/login" : "/api/auth/register-tenant";
    const res = await apiFetch(endpoint, {
      method: "POST",
      body: JSON.stringify(form),
    });
    setLoading(false);
    if (res.pendingActivation) {
      setSuccessMsg(res.message);
      setMode("login");
    } else if (res.token) {
      localStorage.setItem("rms_token", res.token);
      localStorage.setItem("rms_user", JSON.stringify(res.user));
      router.push("/dashboard");
    } else {
      setError(res.error || "Authentication failed");
    }
  };

  const handleForgotPassword = async () => {
    const email = prompt("Enter your registered staff/admin email:");
    if (!email) return;
    setError("");
    setSuccessMsg("");
    const res = await apiFetch("/api/auth/request-reset", {
      method: "POST",
      body: JSON.stringify({ email: email.trim() }),
    });
    if (res.error) {
      setError(res.error);
    } else {
      setSuccessMsg(res.message || "If that email exists, a reset request was logged for your ISP Full Admin.");
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="max-w-md mx-auto px-4 py-14">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
          <div className="flex gap-2 mb-6 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError("");
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                mode === "login" ? "bg-emerald-500 text-slate-950" : "text-slate-400"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError("");
                setSuccessMsg("");
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-bold transition ${
                mode === "register" ? "bg-emerald-500 text-slate-950" : "text-slate-400"
              }`}
            >
              Register ISP Workspace
            </button>
          </div>

          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="text-xl font-bold text-white">
            {mode === "login" ? "ISP Admin Sign In" : "Create ISP SaaS Account"}
          </h1>
          <p className="text-slate-400 text-xs mt-1 mb-5">
            {mode === "login"
              ? "Mag-sign in sa iyong ISP Billing & MikroTik workspace."
              : "Gumawa ng sariling isolated workspace para sa iyong ISP."}
          </p>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs leading-relaxed">
              {successMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            {mode === "register" && (
              <>
                <input
                  required
                  placeholder="ISP / Company Name (e.g. RMS Fiber Net)"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
                <input
                  required
                  placeholder="Owner Full Name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
                <select
                  value={form.planTier}
                  onChange={(e) => setForm({ ...form, planTier: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="STARTER">Starter — ₱143.41/mo (100 subs, 1 MikroTik)</option>
                  <option value="BASIC">Basic — ₱284.15/mo (500 subs, 3 MikroTik)</option>
                  <option value="BUSINESS">Business — ₱562.96/mo (1,000 subs, 5 MikroTik)</option>
                  <option value="PRO">Pro — ₱836.41/mo (2,000 subs, 8 MikroTik)</option>
                  <option value="ENTERPRISE">Enterprise — ₱1,380.59/mo (5,000 subs, 10 MikroTik)</option>
                </select>
              </>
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
            {mode === "login" && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  className="text-xs text-slate-400 hover:text-emerald-400 transition"
                >
                  Forgot password?
                </button>
              </div>
            )}
            <p className="text-[11px] text-slate-400 text-center pt-1">
              By continuing, you agree to our{" "}
              <a href="/privacy" target="_blank" rel="noreferrer" className="text-emerald-400 underline">
                Privacy Policy
              </a>
              .
            </p>
            <button
              disabled={loading}
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm"
            >
              {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create ISP Workspace"}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}