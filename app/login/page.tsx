"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { Lock, CheckCircle2, Upload } from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const MAIN_DOMAINS = ["swifftnet.site", "www.swifftnet.site", "localhost", "127.0.0.1"];

const PLAN_PRICES: Record<string, string> = {
  STARTER: "200",
  BASIC: "500",
  BUSINESS: "1200",
  PRO: "2300",
  ENTERPRISE: "3000",
};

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

  // White-label custom domain branding
  const [tenantBrand, setTenantBrand] = useState<any>(null);
  const [isCustomDomain, setIsCustomDomain] = useState(false);

  // Proof of Payment State (after register)
  const [pendingPayment, setPendingPayment] = useState(false);
  const [payForm, setPayForm] = useState({
    referenceNo: "",
    amount: "200",
    proofImage: "",
  });
  const [submittingPay, setSubmittingPay] = useState(false);

  useEffect(() => {
    const hostname = window.location.hostname.toLowerCase().replace(/^www\./, "");
    const main = MAIN_DOMAINS.includes(hostname) || hostname.endsWith(".vercel.app");

    if (!main) {
      setIsCustomDomain(true);
      setMode("login");
      fetch(`${API_BASE}/api/public/tenant-by-domain?domain=${encodeURIComponent(hostname)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setTenantBrand(data);
        })
        .catch(() => {});
    }
  }, []);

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
      setPayForm((prev) => ({
        ...prev,
        amount: PLAN_PRICES[form.planTier] || "143.41",
      }));
      setPendingPayment(true);
    } else if (res.token) {
      localStorage.setItem("rms_token", res.token);
      localStorage.setItem("rms_user", JSON.stringify(res.user));
      router.push("/dashboard");
    } else {
      setError(res.error || "Authentication failed");
    }
  };

  const handleProofFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Masyadong malaki ang screenshot (max 5MB).");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setPayForm((prev) => ({ ...prev, proofImage: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmitPaymentProof = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    if (!payForm.referenceNo.trim()) {
      setError("Pakilagay ang GCash Reference Number.");
      return;
    }

    setSubmittingPay(true);
    const res = await apiFetch("/api/auth/submit-registration-payment", {
      method: "POST",
      body: JSON.stringify({
        companyName: form.companyName,
        email: form.email,
        planTier: form.planTier,
        referenceNo: payForm.referenceNo.trim(),
        amount: payForm.amount,
        proofImage: payForm.proofImage,
      }),
    });
    setSubmittingPay(false);

    if (res.error) {
      setError(res.error);
    } else {
      setSuccessMsg(
        res.message ||
          "Naipadala na ang proof of payment sa billing@swifftnet.site! Hintayin na lang ang activation ng iyong workspace."
      );
      setPendingPayment(false);
      setPayForm({ referenceNo: "", amount: "200", proofImage: "" });
      setMode("login");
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
      setSuccessMsg(
        res.message ||
          "Kung registered ang email na iyan, nagpadala na kami ng password reset link galing sa billing@swifftnet.site."
      );
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {isCustomDomain ? (
        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-4 py-3">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {tenantBrand?.logoUrl && (
                <img
                  src={tenantBrand.logoUrl}
                  alt={tenantBrand.companyName || "ISP Logo"}
                  className="h-9 w-auto rounded-lg object-contain"
                />
              )}
              <div>
                <p className="font-bold text-white text-sm leading-tight">
                  {tenantBrand?.companyName || "Admin Portal"}
                </p>
                <p className="text-[11px] text-slate-400">Admin & Staff Login</p>
              </div>
            </div>
            <Link
              href="/portal"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
            >
              Back to Client Portal
            </Link>
          </div>
        </header>
      ) : (
        <Navbar />
      )}

      <main className="max-w-md mx-auto px-4 py-14">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
          {!pendingPayment && !isCustomDomain && (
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
          )}

          {isCustomDomain && tenantBrand?.logoUrl ? (
            <img
              src={tenantBrand.logoUrl}
              alt={tenantBrand.companyName || "ISP Logo"}
              className="h-12 w-auto rounded-xl object-contain mb-3"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 mb-3">
              {pendingPayment ? <CheckCircle2 className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
          )}

          <h1 className="text-xl font-bold text-white">
            {pendingPayment
              ? "Submit Payment Proof"
              : mode === "login"
              ? isCustomDomain
                ? `${tenantBrand?.companyName || "ISP"} Admin Sign In`
                : "ISP Admin Sign In"
              : "Create ISP SaaS Account"}
          </h1>
          <p className="text-slate-400 text-xs mt-1 mb-5">
            {pendingPayment
              ? `Ipadala ang bayad sa GCash 0968-385-9759 at i-submit dito para ma-activate ang ${form.companyName}.`
              : mode === "login"
              ? isCustomDomain
                ? `Mag-sign in sa management dashboard ng ${tenantBrand?.companyName || "iyong ISP"}.`
                : "Mag-sign in sa iyong ISP Billing & MikroTik workspace."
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

          {pendingPayment && !isCustomDomain ? (
            <form onSubmit={handleSubmitPaymentProof} className="space-y-3">
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-1">
                <p className="text-slate-400">
                  ISP Workspace: <span className="text-white font-semibold">{form.companyName}</span>
                </p>
                <p className="text-slate-400">
                  Plan: <span className="text-emerald-400 font-semibold">{form.planTier}</span>
                </p>
                <p className="text-slate-400">
                  Email: <span className="text-white">{form.email}</span>
                </p>
                <p className="text-slate-400">
                  GCash: <span className="text-emerald-300 font-bold">0968-385-9759</span>
                </p>
              </div>

              <input
                required
                placeholder="GCash Reference Number"
                value={payForm.referenceNo}
                onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
              <input
                required
                type="number"
                step="0.01"
                placeholder="Amount Paid (₱)"
                value={payForm.amount}
                onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
              <div className="space-y-1">
                <label className="text-[11px] text-slate-400 flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-emerald-400" /> Payment Screenshot (Optional, max 5MB)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleProofFileChange}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
                />
                {payForm.proofImage && (
                  <img
                    src={payForm.proofImage}
                    alt="Payment Proof Preview"
                    className="mt-2 max-h-40 rounded-lg border border-slate-700 object-contain"
                  />
                )}
              </div>

              <button
                disabled={submittingPay}
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm"
              >
                {submittingPay ? "Sending Proof..." : "Submit Payment Proof"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingPayment(false);
                  setMode("login");
                }}
                className="w-full py-2 text-xs text-slate-400 hover:text-white"
              >
                Back to Sign In
              </button>
            </form>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              {mode === "register" && !isCustomDomain && (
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
                    <option value="STARTER">Starter — ₱200/mo (100 subs, 1 MikroTik)</option>
                    <option value="BASIC">Basic — ₱500/mo (500 subs, 3 MikroTik)</option>
                    <option value="BUSINESS">Business — ₱1,200/mo (1,000 subs, 5 MikroTik)</option>
                    <option value="PRO">Pro — ₱2,300/mo (2,000 subs, 8 MikroTik)</option>
                    <option value="ENTERPRISE">Enterprise — ₱3,000/mo (5,000 subs, 10 MikroTik)</option>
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
              {!isCustomDomain && (
                <p className="text-[11px] text-slate-400 text-center pt-1">
                  By continuing, you agree to our{" "}
                  <a href="/privacy" target="_blank" rel="noreferrer" className="text-emerald-400 underline">
                    Privacy Policy
                  </a>
                  .
                </p>
              )}
              <button
                disabled={loading}
                type="submit"
                className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm"
              >
                {loading ? "Please wait..." : mode === "login" ? "Sign In" : "Create ISP Workspace"}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}