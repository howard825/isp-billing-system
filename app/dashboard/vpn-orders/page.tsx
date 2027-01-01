"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Shield, Save, X, Eye, RefreshCw, Power } from "lucide-react";

export default function AdminVpnOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [previewProof, setPreviewProof] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [kickingId, setKickingId] = useState<string | null>(null);
  const [extraActionId, setExtraActionId] = useState<string | null>(null);

  const loadOrders = async (isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await apiFetch("/api/admin/vpn-orders");
      if (Array.isArray(res)) setOrders(res);
    } finally {
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    loadOrders();
    const interval = setInterval(() => {
      loadOrders();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  const handleSave = async (e: React.FormEvent<HTMLFormElement>, id: string) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const res = await apiFetch(`/api/admin/vpn-orders/${id}`, {
      method: "PUT",
      body: JSON.stringify({
        status: fd.get("status"),
        vpnUser: fd.get("vpnUser"),
        vpnPassword: fd.get("vpnPassword"),
        winboxPort: fd.get("winboxPort"),
        sshPort: fd.get("sshPort"),
      }),
    });
    alert(res.message || res.error);
    loadOrders();
  };

  const handleKick = async (id: string, label: string) => {
    if (!confirm(`I-kick (reconnect) ang "${label}" sa VPN server?`)) return;
    setKickingId(id);
    try {
      const res = await apiFetch(`/api/admin/vpn-orders/${id}/kick`, {
        method: "POST",
      });
      alert(res.message || res.error);
      loadOrders();
    } finally {
      setKickingId(null);
    }
  };

  const handleExtraPortStatus = async (epId: string, status: "ACTIVE" | "REJECTED") => {
    if (!confirm(`Sigurado ka bang i-${status === "ACTIVE" ? "APPROVE" : "REJECT"} ang extra port request na ito?`)) return;
    setExtraActionId(epId);
    try {
      const res = await apiFetch(`/api/admin/vpn-extra-ports/${epId}`, {
        method: "PUT",
        body: JSON.stringify({ status }),
      });
      alert(res.message || res.error);
      loadOrders();
    } finally {
      setExtraActionId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
            <Shield className="w-5 h-5 text-emerald-400" /> Remote VPN Orders (Super Admin)
          </h1>
          <p className="text-xs text-slate-400">
            I-verify ang GCash reference, ilagay ang SSTP user/password at Winbox/SSH ports, tapos i-set sa ACTIVE. • Auto-checks every 15s
          </p>
        </div>
        <button
          type="button"
          onClick={() => loadOrders(true)}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-emerald-400 flex items-center gap-1.5 disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
          {refreshing ? "Checking..." : "Refresh Status"}
        </button>
      </div>

      <div className="space-y-4">
        {orders.map((o) => (
          <form
            key={o.id}
            onSubmit={(e) => handleSave(e, o.id)}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white text-sm">{o.label} — {o.customer?.name}</p>
                <p className="text-slate-400">
                  {o.customer?.email} • {o.planCycle} (₱{o.amount}) • Ref:{" "}
                  <span className="text-emerald-400 font-mono">{o.referenceNo}</span>
                </p>
                {o.expiresAt && (
                  <p
                    className={`text-[11px] font-semibold mt-0.5 ${
                      o.daysLeft !== null && o.daysLeft <= 3 ? "text-amber-400" : "text-slate-300"
                    }`}
                  >
                    Expires:{" "}
                    {new Date(o.expiresAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                    {o.daysLeft !== null && (
                      <span>
                        {" "}
                        ({o.daysLeft <= 0 ? "Expired" : `${o.daysLeft} day${o.daysLeft === 1 ? "" : "s"} left`})
                      </span>
                    )}
                  </p>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {o.status === "ACTIVE" && (
                  <>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold flex items-center gap-1.5 border ${
                        o.isConnected
                          ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/40"
                          : "bg-rose-500/15 text-rose-300 border-rose-500/40"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          o.isConnected ? "bg-emerald-400 animate-pulse" : "bg-rose-500"
                        }`}
                      />
                      {o.isConnected
                        ? `CONNECTED${o.uptime ? ` • ${o.uptime}` : ""}`
                        : "OFFLINE (Not connected)"}
                    </span>

                    {o.isConnected && (
                      <button
                        type="button"
                        onClick={() => handleKick(o.id, o.label)}
                        disabled={kickingId === o.id}
                        className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1 disabled:opacity-50"
                      >
                        <Power className="w-3 h-3" />
                        {kickingId === o.id ? "Kicking..." : "Kick"}
                      </button>
                    )}
                  </>
                )}

                {o.proofImageUrl && (
                  <button
                    type="button"
                    onClick={() => setPreviewProof(o.proofImageUrl)}
                    className="text-xs text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 underline"
                  >
                    <Eye className="w-3.5 h-3.5" /> View GCash Proof
                  </button>
                )}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input name="vpnUser" placeholder="SSTP User" defaultValue={o.vpnUser || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <input name="vpnPassword" placeholder="SSTP Password" defaultValue={o.vpnPassword || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <input name="winboxPort" placeholder="Winbox Port (e.g. 8291)" defaultValue={o.winboxPort || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <input name="sshPort" placeholder="SSH/API Port (e.g. 8728)" defaultValue={o.sshPort || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <select name="status" defaultValue={o.status} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold">
                <option value="PENDING">PENDING</option>
                <option value="TRIAL_ACTIVE">TRIAL_ACTIVE</option>
                <option value="TRIAL_EXPIRED">TRIAL_EXPIRED</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>

            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save & Update Order
            </button>

            {/* EXTRA PORTS (TCP) */}
            {o.extraPorts?.length > 0 && (
              <div className="mt-3 pt-3 border-t border-slate-800 space-y-1.5">
                <p className="text-[10px] font-bold uppercase text-slate-400">Extra Ports (TCP)</p>
                {o.extraPorts.map((ep: any) => (
                  <div
                    key={ep.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-[11px] bg-slate-950 border border-slate-800 rounded-lg px-3 py-2"
                  >
                    <div>
                      <span className="font-bold text-white">{ep.label}</span>
                      <span className="text-slate-400"> (→ TCP {ep.targetPort})</span>
                      {ep.publicPort && (
                        <span className="font-mono text-emerald-400 ml-2 font-bold">
                          remotemk.swifftnet.site:{ep.publicPort}
                        </span>
                      )}
                      {ep.amount > 0 ? (
                        <span className="text-amber-300 ml-2">
                          ₱{ep.amount} • Ref: <span className="font-mono">{ep.referenceNo || "-"}</span>
                        </span>
                      ) : (
                        <span className="text-emerald-400/80 ml-2 font-semibold">FREE (1st extra)</span>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      {ep.proofImageUrl && (
                        <button
                          type="button"
                          onClick={() => setPreviewProof(ep.proofImageUrl)}
                          className="text-[10px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 underline"
                        >
                          <Eye className="w-3 h-3" /> Proof
                        </button>
                      )}

                      {ep.status === "PENDING" ? (
                        <>
                          <button
                            type="button"
                            disabled={extraActionId === ep.id}
                            onClick={() => handleExtraPortStatus(ep.id, "ACTIVE")}
                            className="px-2.5 py-1 rounded bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-[10px] disabled:opacity-50"
                          >
                            {extraActionId === ep.id ? "..." : "Approve"}
                          </button>
                          <button
                            type="button"
                            disabled={extraActionId === ep.id}
                            onClick={() => handleExtraPortStatus(ep.id, "REJECTED")}
                            className="px-2.5 py-1 rounded bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 font-bold text-[10px] disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </>
                      ) : (
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            ep.status === "ACTIVE"
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-rose-500/20 text-rose-300"
                          }`}
                        >
                          {ep.status}
                        </span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>
        ))}
      </div>

      {/* GCASH PROOF PREVIEW MODAL */}
      {previewProof && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewProof(null)}
        >
          <div
            className="relative max-w-2xl w-full bg-slate-900 border border-slate-700 rounded-2xl p-4 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">GCash Payment Proof</h3>
              <button
                type="button"
                onClick={() => setPreviewProof(null)}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="max-h-[75vh] overflow-auto rounded-xl bg-slate-950 flex items-center justify-center p-2">
              <img
                src={previewProof}
                alt="GCash Proof"
                className="max-w-full max-h-[70vh] object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}