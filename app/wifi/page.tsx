"use client";

import React, { Suspense, useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  Wifi,
  Coins,
  Ticket,
  Pause,
  Play,
  Clock,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const secs = s % 60;
  if (hrs > 0) return `${hrs}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
  return `${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}

function WifiPortalContent() {
  const searchParams = useSearchParams();
  const siteId = searchParams.get("site") || "";
  const mac = searchParams.get("mac") || "";
  const ip = searchParams.get("ip") || "";

  const [siteInfo, setSiteInfo] = useState<any>(null);
  const [session, setSession] = useState<any>(null);
  const [remainingSecs, setRemainingSecs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Insert Coin Mode
  const [insertMode, setInsertMode] = useState(false);
  const [insertCountdown, setInsertCountdown] = useState(60);

  // Voucher
  const [voucherCode, setVoucherCode] = useState("");
  const [busy, setBusy] = useState(false);

  const loadPortal = useCallback(async () => {
    if (!siteId) {
      setError("Walang Site ID sa URL. Kumonekta muna sa PisoWiFi Hotspot.");
      setLoading(false);
      return;
    }
    try {
      const [siteRes, statusRes] = await Promise.all([
        fetch(`${API_URL}/api/piso/portal/${encodeURIComponent(siteId)}`),
        mac
          ? fetch(
              `${API_URL}/api/piso/portal/status?siteId=${encodeURIComponent(siteId)}&mac=${encodeURIComponent(mac)}`
            )
          : Promise.resolve(null),
      ]);

      if (siteRes.ok) setSiteInfo(await siteRes.json());
      if (statusRes && statusRes.ok) {
        const st = await statusRes.json();
        setSession(st);
        setRemainingSecs(Number(st?.remainingSeconds || 0));
      }
      setError("");
    } catch {
      setError("Hindi maka-connect sa PisoWiFi cloud server.");
    } finally {
      setLoading(false);
    }
  }, [siteId, mac]);

  useEffect(() => {
    loadPortal();
  }, [loadPortal]);

  // Local countdown tick kapag active
  useEffect(() => {
    if (!session || session.status !== "ACTIVE" || remainingSecs <= 0) return;
    const t = setInterval(() => setRemainingSecs((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [session, remainingSecs]);

  // Polling habang naka-Insert Coin Mode
  useEffect(() => {
    if (!insertMode) return;
    setInsertCountdown(60);

    const cd = setInterval(() => {
      setInsertCountdown((c) => {
        if (c <= 1) {
          setInsertMode(false);
          return 0;
        }
        return c - 1;
      });
    }, 1000);

    const poll = setInterval(() => {
      loadPortal();
    }, 2000);

    return () => {
      clearInterval(cd);
      clearInterval(poll);
    };
  }, [insertMode, loadPortal]);

  const handleStartInsertCoin = async () => {
    if (!siteId || !mac) {
      return setError("Kailangan ng MAC address mula sa MikroTik Hotspot.");
    }
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/insert-coin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, mac, ip }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Hindi mabuksan ang coin slot.");
      setInsertMode(true);
      setMessage("Handa na! Maghulog ng barya o bill sa vendo machine.");
    } catch {
      setError("Network error habang binubuksan ang coin slot.");
    } finally {
      setBusy(false);
    }
  };

  const handleRedeemVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!voucherCode.trim() || !siteId || !mac) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/voucher`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          siteId,
          mac,
          ip,
          code: voucherCode.trim().toUpperCase(),
        }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Invalid o gamit na ang voucher code.");
      setVoucherCode("");
      setMessage(data.message || "Voucher redeemed! Connected ka na.");
      await loadPortal();
    } catch {
      setError("Network error habang nire-redeem ang voucher.");
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePause = async () => {
    if (!session || !siteId || !mac) return;
    setBusy(true);
    setMessage("");
    setError("");
    const action = session.status === "PAUSED" ? "resume" : "pause";
    try {
      const res = await fetch(`${API_URL}/api/piso/portal/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ siteId, mac }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || `Failed to ${action} time.`);
      setMessage(action === "pause" ? "Time paused." : "Time resumed!");
      await loadPortal();
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-5 shadow-2xl">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <Wifi className="w-6 h-6 text-emerald-400" />
          </div>
          <h1 className="text-lg font-extrabold text-white pt-1">
            {siteInfo?.name || "SwifftNet PisoWiFi"}
          </h1>
          <p className="text-[11px] font-mono text-slate-400">
            {mac ? `MAC: ${mac}` : "Preview Mode (No MAC detected)"}
          </p>
        </div>

        {/* Alerts */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}
        {message && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        {/* Active / Paused Timer */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-center space-y-2">
          <p className="text-[11px] uppercase tracking-wider text-slate-400 flex items-center justify-center gap-1">
            <Clock className="w-3.5 h-3.5" /> Remaining Time
          </p>
          <p className="text-3xl font-extrabold font-mono text-emerald-400">
            {loading ? "..." : formatTime(remainingSecs)}
          </p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {remainingSecs > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={handleTogglePause}
                className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {session?.status === "PAUSED" ? (
                  <>
                    <Play className="w-3.5 h-3.5 text-emerald-400" /> Resume Time
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 text-amber-400" /> Pause Time
                  </>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={loadPortal}
              className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
              title="Refresh Status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Insert Coin Button */}
        {insertMode ? (
          <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/40 text-center space-y-2">
            <p className="text-xs font-extrabold text-emerald-300">
              Maghulog na ng barya o bill...
            </p>
            <p className="text-2xl font-mono font-extrabold text-white">{insertCountdown}s</p>
            <button
              type="button"
              onClick={() => setInsertMode(false)}
              className="px-4 py-1.5 rounded-xl bg-slate-900 text-xs font-bold text-slate-300 hover:text-white"
            >
              Done / Cancel
            </button>
          </div>
        ) : (
          <button
            type="button"
            disabled={busy || !siteId}
            onClick={handleStartInsertCoin}
            className="w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            <Coins className="w-5 h-5" /> Insert Coin / Bill
          </button>
        )}

        {/* Voucher Form */}
        <form onSubmit={handleRedeemVoucher} className="space-y-2 pt-1">
          <label className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
            <Ticket className="w-3.5 h-3.5 text-emerald-400" /> Have a Voucher Code?
          </label>
          <div className="flex gap-2">
            <input
              placeholder="Enter code (e.g. SW-XXXX)"
              value={voucherCode}
              onChange={(e) => setVoucherCode(e.target.value)}
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono uppercase focus:outline-none focus:border-emerald-500"
            />
            <button
              type="submit"
              disabled={busy || !voucherCode.trim()}
              className="px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-slate-950 font-extrabold text-xs disabled:opacity-50"
            >
              Redeem
            </button>
          </div>
        </form>

        {/* WiFi Rates */}
        {siteInfo?.rates?.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <p className="text-xs font-bold text-slate-300">WiFi Rates</p>
            <div className="grid grid-cols-2 gap-2">
              {siteInfo.rates.map((r: any) => (
                <div
                  key={r.id}
                  className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <p className="text-xs font-bold text-white">{r.label}</p>
                    <p className="text-[10px] text-slate-400">{r.minutes} mins</p>
                  </div>
                  <span className="text-xs font-extrabold text-emerald-400">₱{r.amountPhp}</span>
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
          Loading PisoWiFi Portal...
        </div>
      }
    >
      <WifiPortalContent />
    </Suspense>
  );
}