"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Wifi,
  Clock,
  Pause,
  Play,
  Ticket,
  Coins,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

function formatTimer(totalSec: number) {
  const s = Math.max(0, Math.floor(totalSec));
  const d = Math.floor(s / 86400);
  const h = Math.floor((s % 86400) / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  if (d > 0) return `${d}d ${pad(h)}:${pad(m)}:${pad(sec)}`;
  return `${pad(h)}:${pad(m)}:${pad(sec)}`;
}

function WifiPortalContent() {
  const searchParams = useSearchParams();
  const siteId = searchParams.get("site") || "";
  const mac = (searchParams.get("mac") || "").toUpperCase();
  const ip = searchParams.get("ip") || "";

  const [loading, setLoading] = useState(true);
  const [site, setSite] = useState<any>(null);
  const [rates, setRates] = useState<any[]>([]);
  const [vendos, setVendos] = useState<any[]>([]);
  const [session, setSession] = useState<any>(null);
  const [remaining, setRemaining] = useState(0);

  const [voucherCode, setVoucherCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [coinWindowSec, setCoinWindowSec] = useState(0);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadStatus = async (silent = false) => {
    if (!siteId) {
      setLoading(false);
      return;
    }
    if (!silent) setLoading(true);
    try {
      const url = `${API_URL}/api/piso/portal/status?siteId=${encodeURIComponent(siteId)}&mac=${encodeURIComponent(mac)}`;
      const res = await fetch(url);
      const data = await res.json();
      if (!res.ok) {
        if (!silent) setMessage({ type: "err", text: data.error || "Hindi ma-load ang portal." });
        return;
      }
      setSite(data.site);
      setRates(data.rates || []);
      setVendos(data.vendos || []);
      setSession(data.session);
      setRemaining(data.session?.remainingSeconds || 0);
    } catch {
      if (!silent) setMessage({ type: "err", text: "Walang koneksyon sa server." });
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    loadStatus();
  }, [siteId, mac]);

  // Local countdown para smooth ang timer display habang ACTIVE
  useEffect(() => {
    if (!session || session.status !== "ACTIVE" || remaining <= 0) return;
    const t = setInterval(() => {
      setRemaining((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [session?.status, remaining > 0]);

  // Coin slot countdown
  useEffect(() => {
    if (coinWindowSec <= 0) return;
    const t = setInterval(() => {
      setCoinWindowSec((prev) => Math.max(0, prev - 1));
      if (coinWindowSec % 2 === 0) loadStatus(true);
    }, 1000);
    return () => clearInterval(t);
  }, [coinWindowSec]);

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim()) return;
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/redeem`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, mac, ip, code: voucherCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage({ type: "err", text: data.error || "Invalid voucher." });
      setVoucherCode("");
      setSession(data.session);
      setRemaining(data.session.remainingSeconds);
      setMessage({ type: "ok", text: data.message || "Connected ka na!" });
    } finally {
      setSubmitting(false);
    }
  };

  const handlePause = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/pause`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, mac }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage({ type: "err", text: data.error || "Failed to pause." });
      setSession(data.session);
      setRemaining(data.session.remainingSeconds);
      setMessage({ type: "ok", text: "Naka-pause na ang oras mo." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleResume = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/resume`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, mac }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage({ type: "err", text: data.error || "Failed to resume." });
      setSession(data.session);
      setRemaining(data.session.remainingSeconds);
      setMessage({ type: "ok", text: "Connected ka na ulit!" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleInsertCoin = async (vendoId: string) => {
    setSubmitting(true);
    setMessage(null);
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/insert-coin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ vendoId, mac }),
      });
      const data = await res.json();
      if (!res.ok) return setMessage({ type: "err", text: data.error || "Hindi ma-lock ang coin slot." });
      setCoinWindowSec(60);
      setMessage({ type: "ok", text: data.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (!siteId) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-4">
        <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center space-y-2">
          <Wifi className="w-8 h-8 text-emerald-400 mx-auto" />
          <h1 className="font-bold text-white">SwifftNet Cloud PisoWiFi</h1>
          <p className="text-xs text-slate-400">
            Kumonekta sa Hotspot WiFi para ma-redirect nang kusa sa portal na ito.
          </p>
        </div>
      </div>
    );
  }

  const isActive = session?.status === "ACTIVE" && remaining > 0;
  const isPaused = session?.status === "PAUSED" && remaining > 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center">
              <Wifi className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold text-white">{site?.name || "PisoWiFi Portal"}</h1>
              <p className="text-[11px] font-mono text-slate-400">MAC: {mac || "N/A"}</p>
            </div>
          </div>
          <button
            onClick={() => loadStatus()}
            className="p-2 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-emerald-400"
            title="Refresh"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>

        {/* Status Alert */}
        {message && (
          <div
            className={`p-3 rounded-xl text-xs flex items-start gap-2 border ${
              message.type === "ok"
                ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-300"
                : "bg-rose-500/10 border-rose-500/30 text-rose-300"
            }`}
          >
            {message.type === "ok" ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{message.text}</span>
          </div>
        )}

        {/* Timer Card */}
        <div className="p-5 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-3">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider">
            <span
              className={`w-2 h-2 rounded-full ${
                isActive ? "bg-emerald-400 animate-pulse" : isPaused ? "bg-amber-400" : "bg-rose-500"
              }`}
            />
            <span className={isActive ? "text-emerald-400" : isPaused ? "text-amber-400" : "text-slate-400"}>
              {isActive ? "Connected" : isPaused ? "Paused" : "Disconnected"}
            </span>
          </div>

          <div className="text-4xl font-mono font-extrabold text-white tracking-wider">
            {formatTimer(remaining)}
          </div>

          <div className="flex justify-center gap-2 pt-1">
            {isActive && (
              <button
                onClick={handlePause}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Pause className="w-3.5 h-3.5" /> Pause Time
              </button>
            )}
            {isPaused && (
              <button
                onClick={handleResume}
                disabled={submitting}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5" /> Resume Time
              </button>
            )}
          </div>
        </div>

        {/* Insert Coin Buttons (kung may physical vendo) */}
        {vendos.length > 0 && (
          <div className="space-y-2">
            {coinWindowSec > 0 ? (
              <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-center space-y-1">
                <p className="text-xs font-bold text-emerald-300">Ready! Maghulos na ng barya...</p>
                <p className="text-2xl font-mono font-extrabold text-white">{coinWindowSec}s</p>
              </div>
            ) : (
              vendos.map((v) => (
                <button
                  key={v.id}
                  onClick={() => handleInsertCoin(v.id)}
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  <Coins className="w-4 h-4" /> Insert Coin ({v.name})
                </button>
              ))
            )}
          </div>
        )}

        {/* Voucher Redeem Form */}
        <form onSubmit={handleRedeem} className="space-y-2">
          <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5 text-emerald-400" /> Enter Voucher Code
          </label>
          <div className="flex gap-2">
            <input
              required
              placeholder="e.g. A1B2C3"
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase tracking-widest"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-white text-xs font-bold transition disabled:opacity-50"
            >
              Redeem
            </button>
          </div>
        </form>

        {/* Rates */}
        {rates.length > 0 && (
          <div className="border-t border-slate-800 pt-4 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-emerald-400" /> WiFi Rates
            </p>
            <div className="grid grid-cols-2 gap-2">
              {rates.map((r) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
                >
                  <span className="text-xs font-bold text-emerald-400">₱{r.amountPhp}</span>
                  <span className="text-[11px] text-slate-300">{r.label}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function WifiPortalPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center text-xs">
          Loading WiFi Portal...
        </div>
      }
    >
      <WifiPortalContent />
    </Suspense>
  );
}