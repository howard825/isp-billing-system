"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  KeyRound,
  Plus,
  Copy,
  Check,
  RefreshCw,
  RotateCcw,
  Lock,
  LogOut,
  ArrowLeft,
  ShieldAlert,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const TOKEN_KEY = "pisowifi_admin_token";

export default function PisoSuperAdminPage() {
  // Auth
  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Licenses
  const [licenses, setLicenses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);
  const [filter, setFilter] = useState<"ALL" | "UNUSED" | "BOUND">("ALL");

  // Generator Form
  const [genForm, setGenForm] = useState({ type: "MAIN", count: "1", notes: "" });
  const [generating, setGenerating] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);

  useEffect(() => {
    const saved =
      localStorage.getItem(TOKEN_KEY) ||
      localStorage.getItem("token") ||
      localStorage.getItem("rms_vpn_token");
    if (saved) setToken(saved);
    setAuthChecked(true);
  }, []);

  const authHeaders = (extra: Record<string, string> = {}) => ({
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) return setLoginError(data.error || "Invalid credentials.");
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setLoginPassword("");
    } catch {
      setLoginError("Hindi maka-connect sa server.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setLicenses([]);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  const loadLicenses = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/piso/superadmin/licenses`, {
        headers: authHeaders(),
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) setLicenses(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) loadLicenses();
  }, [token]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setGenerating(true);
    try {
      const res = await fetch(`${API_URL}/api/piso/superadmin/licenses`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          type: genForm.type,
          count: Number(genForm.count) || 1,
          notes: genForm.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to generate licenses.");
      setGenForm({ ...genForm, count: "1", notes: "" });
      await loadLicenses();
    } finally {
      setGenerating(false);
    }
  };

  const handleReset = async (lic: any) => {
    if (
      !confirm(
        `I-unbind ang license ${lic.licenseKey} sa kasalukuyang vendo? Pwede na itong i-activate ulit sa bagong ESP board.`
      )
    ) {
      return;
    }
    setResettingId(lic.id);
    try {
      const res = await fetch(
        `${API_URL}/api/piso/superadmin/licenses/${encodeURIComponent(lic.id)}/reset`,
        {
          method: "POST",
          headers: authHeaders(),
        }
      );
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to reset license.");
      alert(data.message || "License reset!");
      await loadLicenses();
    } finally {
      setResettingId(null);
    }
  };

  const filtered = licenses.filter((l) => {
    if (filter === "UNUSED") return !l.boundVendoId;
    if (filter === "BOUND") return Boolean(l.boundVendoId);
    return true;
  });

  const totalMain = licenses.filter((l) => l.type === "MAIN").length;
  const totalSub = licenses.filter((l) => l.type === "SUB").length;
  const totalRevenue = licenses.reduce((sum, l) => sum + (Number(l.pricePhp) || 0), 0);

  if (!authChecked) return null;

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-amber-400" />
            </div>
            <h1 className="text-lg font-extrabold text-white pt-1">Super Admin Login</h1>
            <p className="text-xs text-slate-400">SwifftNet PisoWiFi License Console</p>
          </div>
          {loginError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center">
              {loginError}
            </div>
          )}
          <input
            required
            type="email"
            placeholder="Super Admin Email"
            value={loginEmail}
            onChange={(e) => setLoginEmail(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-amber-500"
          />
          <input
            required
            type="password"
            placeholder="Password"
            value={loginPassword}
            onChange={(e) => setLoginPassword(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-amber-500"
          />
          <button
            type="submit"
            disabled={loginLoading}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-slate-950 font-extrabold text-xs disabled:opacity-50"
          >
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <ShieldAlert className="w-5 h-5 text-amber-400" /> PisoWiFi License Console
            </h1>
            <p className="text-xs text-slate-400">
              Generate lifetime license keys (₱300 MAIN / ₱200 SUB) at mag-reset/transfer ng hardware bindings.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/wifi/admin"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-amber-500/40 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Admin Dashboard
            </Link>
            <button
              onClick={loadLicenses}
              className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-amber-400 hover:border-amber-500/40"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">MAIN Licenses (₱300)</p>
            <p className="text-2xl font-extrabold text-emerald-400 mt-1">{totalMain}</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">SUB Licenses (₱200)</p>
            <p className="text-2xl font-extrabold text-sky-400 mt-1">{totalSub}</p>
          </div>
          <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-xs text-slate-400">Total Issued Value</p>
            <p className="text-2xl font-extrabold text-amber-400 mt-1">₱{totalRevenue.toLocaleString()}</p>
          </div>
        </div>

        {/* Generate Form */}
        <form
          onSubmit={handleGenerate}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
        >
          <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Generate New License Keys
          </h2>
          <div className="grid sm:grid-cols-4 gap-3">
            <select
              value={genForm.type}
              onChange={(e) => setGenForm({ ...genForm, type: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            >
              <option value="MAIN">MAIN Vendo — ₱300 Lifetime</option>
              <option value="SUB">SUB Vendo — ₱200 Lifetime</option>
            </select>
            <input
              type="number"
              min={1}
              max={50}
              placeholder="Qty (max 50)"
              value={genForm.count}
              onChange={(e) => setGenForm({ ...genForm, count: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
            <input
              placeholder="Notes (e.g. Juan - GCash Ref #1234)"
              value={genForm.notes}
              onChange={(e) => setGenForm({ ...genForm, notes: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
            <button
              type="submit"
              disabled={generating}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs disabled:opacity-50 flex items-center justify-center gap-1.5"
            >
              <KeyRound className="w-3.5 h-3.5" />
              {generating ? "Generating..." : "Generate Key(s)"}
            </button>
          </div>
        </form>

        {/* Filter & List */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-white">Issued Licenses ({filtered.length})</h2>
            <div className="flex gap-2">
              {(["ALL", "UNUSED", "BOUND"] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-3 py-1 rounded-lg text-[11px] font-bold transition ${
                    filter === f
                      ? "bg-amber-500 text-slate-950"
                      : "bg-slate-950 text-slate-400 hover:text-white border border-slate-800"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            {filtered.length === 0 ? (
              <p className="text-xs text-slate-400 py-6 text-center">Walang license keys sa filter na ito.</p>
            ) : (
              filtered.map((lic) => {
                const isBound = Boolean(lic.boundVendoId);
                return (
                  <div
                    key={lic.id}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-extrabold text-emerald-400">
                          {lic.licenseKey}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            lic.type === "MAIN"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-sky-500/20 text-sky-300"
                          }`}
                        >
                          {lic.type} • ₱{lic.pricePhp}
                        </span>
                        <span
                          className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
                            isBound
                              ? "bg-amber-500/20 text-amber-300"
                              : "bg-slate-800 text-slate-300"
                          }`}
                        >
                          {isBound ? "BOUND" : "UNUSED"}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {lic.notes ? `${lic.notes} • ` : ""}
                        {isBound
                          ? `Site: ${lic.boundSiteId} • Vendo: ${lic.boundVendoId}`
                          : "Ready to activate"}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => copyText(lic.id, lic.licenseKey)}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1"
                      >
                        {copied === lic.id ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        {copied === lic.id ? "Copied!" : "Copy"}
                      </button>

                      {isBound && (
                        <button
                          type="button"
                          disabled={resettingId === lic.id}
                          onClick={() => handleReset(lic)}
                          className="px-2.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                        >
                          <RotateCcw className="w-3 h-3" />
                          {resettingId === lic.id ? "Resetting..." : "Reset / Transfer"}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}