"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Shield, Save, X, Eye } from "lucide-react";

export default function AdminVpnOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [previewProof, setPreviewProof] = useState<string | null>(null);

  const loadOrders = async () => {
    const res = await apiFetch("/api/admin/vpn-orders");
    if (Array.isArray(res)) setOrders(res);
  };

  useEffect(() => {
    loadOrders();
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-white flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-400" /> Remote VPN Orders (Super Admin)
        </h1>
        <p className="text-xs text-slate-400">
          I-verify ang GCash reference, ilagay ang SSTP user/password at Winbox/SSH ports, tapos i-set sa ACTIVE.
        </p>
      </div>

      <div className="space-y-4">
        {orders.map((o) => (
          <form
            key={o.id}
            onSubmit={(e) => handleSave(e, o.id)}
            className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3"
          >
            <div className="flex flex-wrap justify-between gap-2 text-xs">
              <div>
                <p className="font-bold text-white text-sm">{o.label} — {o.customer?.name}</p>
                <p className="text-slate-400">
                  {o.customer?.email} • {o.planCycle} (₱{o.amount}) • Ref:{" "}
                  <span className="text-emerald-400 font-mono">{o.referenceNo}</span>
                </p>
              </div>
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

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              <input name="vpnUser" placeholder="SSTP User" defaultValue={o.vpnUser || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <input name="vpnPassword" placeholder="SSTP Password" defaultValue={o.vpnPassword || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <input name="winboxPort" placeholder="Winbox Port (e.g. 8291)" defaultValue={o.winboxPort || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <input name="sshPort" placeholder="SSH/API Port (e.g. 8728)" defaultValue={o.sshPort || ""} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              <select name="status" defaultValue={o.status} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold">
                <option value="PENDING">PENDING</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="REJECTED">REJECTED</option>
              </select>
            </div>

            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center gap-1.5">
              <Save className="w-3.5 h-3.5" /> Save & Update Order
            </button>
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