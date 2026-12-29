"use client";

import React, { useEffect, useState } from "react";
import { Activity, Plus, RefreshCw, Server, AlertTriangle, CheckCircle2, Radio, Settings2 } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

export default function OltMonitorPage() {
  const [tab, setTab] = useState<"devices" | "profiles" | "signals" | "tickets">("devices");
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pollingId, setPollingId] = useState<string | null>(null);

  const [devices, setDevices] = useState<any[]>([]);
  const [profiles, setProfiles] = useState<any[]>([]);
  const [weakOnus, setWeakOnus] = useState<any[]>([]);
  const [tickets, setTickets] = useState<any[]>([]);
  const [incidents, setIncidents] = useState<any[]>([]);

  const [deviceForm, setDeviceForm] = useState({
    name: "",
    host: "",
    snmpPort: 161,
    snmpCommunity: "public",
    snmpVersion: "2c",
    vendorProfileId: "",
  });

  const [profileForm, setProfileForm] = useState({
    vendor: "VSOL",
    ponType: "GPON",
    modelPattern: "",
    oidOnuRxPower: "",
    oidOnuTxPower: "",
    oidOnuStatus: "",
    oidOnuSerial: "",
    rxScaleDivider: 100,
  });

  const fetchAll = async (tkn: string) => {
    const headers = { Authorization: `Bearer ${tkn}` };
    const [dRes, pRes, wRes, tRes, iRes] = await Promise.all([
      fetch(`${API_URL}/api/olt/devices`, { headers }),
      fetch(`${API_URL}/api/olt/vendor-profiles`, { headers }),
      fetch(`${API_URL}/api/olt/weak-onus?threshold=-23`, { headers }),
      fetch(`${API_URL}/api/olt/tickets`, { headers }),
      fetch(`${API_URL}/api/olt/incidents`, { headers }),
    ]);
    if (dRes.ok) setDevices(await dRes.json());
    if (pRes.ok) setProfiles(await pRes.json());
    if (wRes.ok) setWeakOnus(await wRes.json());
    if (tRes.ok) setTickets(await tRes.json());
    if (iRes.ok) setIncidents(await iRes.json());
  };

  useEffect(() => {
    const tkn = localStorage.getItem("rms_token") || localStorage.getItem("token");
    if (tkn) {
      setToken(tkn);
      fetchAll(tkn);
    }
  }, []);

  const handleAddDevice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/olt/devices`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(deviceForm),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to add OLT device.");
      setDeviceForm({ name: "", host: "", snmpPort: 161, snmpCommunity: "public", snmpVersion: "2c", vendorProfileId: "" });
      fetchAll(token);
    } finally {
      setLoading(false);
    }
  };

  const handleAddProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/olt/vendor-profiles`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(profileForm),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to add vendor profile.");
      setProfileForm({
        vendor: "VSOL",
        ponType: "GPON",
        modelPattern: "",
        oidOnuRxPower: "",
        oidOnuTxPower: "",
        oidOnuStatus: "",
        oidOnuSerial: "",
        rxScaleDivider: 100,
      });
      fetchAll(token);
    } finally {
      setLoading(false);
    }
  };

  const handlePollNow = async (deviceId: string) => {
    if (!token) return;
    setPollingId(deviceId);
    try {
      const res = await fetch(`${API_URL}/api/olt/devices/${deviceId}/poll`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Poll failed.");
      alert(data.message);
      fetchAll(token);
    } finally {
      setPollingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5">
        <div>
          <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
            <Radio className="w-5 h-5 text-emerald-400" /> OLT Optical Monitor
          </h1>
          <p className="text-xs text-slate-400">
            Multi-vendor GPON/EPON SNMP polling, fiber bend detection & auto tech dispatch
          </p>
        </div>
        <button
          onClick={() => token && fetchAll(token)}
          className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-emerald-400 flex items-center gap-1.5"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh
        </button>
      </div>

      {/* TABS */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: "devices", label: `OLT Devices (${devices.length})`, icon: Server },
          { id: "profiles", label: `Vendor Profiles (${profiles.length})`, icon: Settings2 },
          { id: "signals", label: `Weak / Drop Signals (${weakOnus.length})`, icon: Activity },
          { id: "tickets", label: `Tickets (${tickets.length}) & Incidents (${incidents.length})`, icon: AlertTriangle },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition ${
                tab === t.id
                  ? "bg-emerald-500 text-slate-950 border-emerald-400"
                  : "bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700"
              }`}
            >
              <Icon className="w-3.5 h-3.5" /> {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: DEVICES */}
      {tab === "devices" && (
        <div className="space-y-4">
          <form onSubmit={handleAddDevice} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white flex items-center gap-2">
              <Plus className="w-4 h-4 text-emerald-400" /> Add OLT Device
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              <input
                required
                placeholder="OLT Name (e.g. Main V-SOL 4-PON)"
                value={deviceForm.name}
                onChange={(e) => setDeviceForm({ ...deviceForm, name: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
              <input
                required
                placeholder="Host / IP (e.g. 192.168.8.200)"
                value={deviceForm.host}
                onChange={(e) => setDeviceForm({ ...deviceForm, host: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <select
                required
                value={deviceForm.vendorProfileId}
                onChange={(e) => setDeviceForm({ ...deviceForm, vendorProfileId: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="">Select Vendor Profile</option>
                {profiles.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.vendor} — {p.ponType} {p.modelPattern ? `(${p.modelPattern})` : ""}
                  </option>
                ))}
              </select>
              <input
                placeholder="SNMP Community (default: public)"
                value={deviceForm.snmpCommunity}
                onChange={(e) => setDeviceForm({ ...deviceForm, snmpCommunity: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
              <input
                type="number"
                placeholder="SNMP Port (161)"
                value={deviceForm.snmpPort}
                onChange={(e) => setDeviceForm({ ...deviceForm, snmpPort: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
              >
                {loading ? "Saving..." : "Save OLT Device"}
              </button>
            </div>
          </form>

          <div className="grid md:grid-cols-2 gap-3">
            {devices.map((d) => (
              <div key={d.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div>
                  <h3 className="font-bold text-white text-sm">{d.name}</h3>
                  <p className="text-xs text-slate-400 font-mono">
                    {d.host}:{d.snmpPort} • {d.vendorProfile?.vendor} {d.vendorProfile?.ponType}
                  </p>
                  <p className="text-[11px] text-emerald-400 mt-1">Tracked ONUs: {d._count?.onus || 0}</p>
                </div>
                <button
                  onClick={() => handlePollNow(d.id)}
                  disabled={pollingId === d.id}
                  className="px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center gap-1 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${pollingId === d.id ? "animate-spin" : ""}`} />
                  {pollingId === d.id ? "Polling..." : "Poll Now"}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: VENDOR PROFILES */}
      {tab === "profiles" && (
        <div className="space-y-4">
          <form onSubmit={handleAddProfile} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-white">Add SNMP Vendor Profile</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <select
                value={profileForm.vendor}
                onChange={(e) => setProfileForm({ ...profileForm, vendor: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="VSOL">V-SOL</option>
                <option value="CDATA">C-Data</option>
                <option value="HUAWEI">Huawei</option>
                <option value="ZTE">ZTE</option>
                <option value="FIBERHOME">FiberHome</option>
                <option value="BDCOM">BDCOM</option>
                <option value="GENERIC">Generic</option>
              </select>
              <select
                value={profileForm.ponType}
                onChange={(e) => setProfileForm({ ...profileForm, ponType: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="GPON">GPON</option>
                <option value="EPON">EPON</option>
              </select>
              <input
                placeholder="Model Pattern (e.g. V1600G*)"
                value={profileForm.modelPattern}
                onChange={(e) => setProfileForm({ ...profileForm, modelPattern: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
              <input
                type="number"
                placeholder="RX Scale Divider (100)"
                value={profileForm.rxScaleDivider}
                onChange={(e) => setProfileForm({ ...profileForm, rxScaleDivider: Number(e.target.value) })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <input
                required
                placeholder="OID RX Power"
                value={profileForm.oidOnuRxPower}
                onChange={(e) => setProfileForm({ ...profileForm, oidOnuRxPower: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <input
                placeholder="OID TX Power (optional)"
                value={profileForm.oidOnuTxPower}
                onChange={(e) => setProfileForm({ ...profileForm, oidOnuTxPower: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <input
                placeholder="OID Status (optional)"
                value={profileForm.oidOnuStatus}
                onChange={(e) => setProfileForm({ ...profileForm, oidOnuStatus: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
              <input
                placeholder="OID Serial No. (optional)"
                value={profileForm.oidOnuSerial}
                onChange={(e) => setProfileForm({ ...profileForm, oidOnuSerial: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
              />
            </div>
            <button type="submit" disabled={loading} className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs">
              Save Vendor Profile
            </button>
          </form>

          <div className="grid md:grid-cols-2 gap-3">
            {profiles.map((p) => (
              <div key={p.id} className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-xs space-y-1">
                <p className="font-bold text-white">
                  {p.vendor} • {p.ponType} {p.modelPattern ? `(${p.modelPattern})` : ""}
                </p>
                <p className="font-mono text-slate-400">RX OID: {p.oidOnuRxPower || "-"}</p>
                <p className="text-slate-400">Divider: {p.rxScaleDivider}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: WEAK / DROP SIGNALS */}
      {tab === "signals" && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-950 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3">PON/ONU</th>
                <th className="p-3">Serial</th>
                <th className="p-3">Baseline</th>
                <th className="p-3">Current RX</th>
                <th className="p-3">Status</th>
                <th className="p-3">Drops</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {weakOnus.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-6 text-center text-slate-400">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 mx-auto mb-1" />
                    Walang weak o degraded optical signals sa ngayon.
                  </td>
                </tr>
              ) : (
                weakOnus.map((o) => (
                  <tr key={o.id} className="hover:bg-slate-950/60">
                    <td className="p-3 font-mono text-white">{o.ponPort}:{o.onuIndex}</td>
                    <td className="p-3 font-mono text-slate-300">{o.serialNo}</td>
                    <td className="p-3 text-slate-400">{o.baselineRxPower ?? "-"} dBm</td>
                    <td className="p-3 font-bold text-rose-400">{o.lastRxPower ?? "-"} dBm</td>
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 font-bold text-[10px]">
                        {o.lastStatus}
                      </span>
                    </td>
                    <td className="p-3 text-amber-300 font-bold">{o.consecutiveDrops}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* TAB 4: TICKETS & INCIDENTS */}
      {tab === "tickets" && (
        <div className="space-y-4">
          <div className="space-y-2">
            <h2 className="text-sm font-bold text-white">Mass PON Incidents</h2>
            {incidents.length === 0 ? (
              <p className="text-xs text-slate-400">Walang active mass PON drop incidents.</p>
            ) : (
              incidents.map((inc) => (
                <div key={inc.id} className="p-4 rounded-xl bg-rose-950/30 border border-rose-500/40 text-xs flex justify-between items-center">
                  <div>
                    <p className="font-bold text-rose-300">PON {inc.ponPort} — {inc.affectedOnus} ONUs affected</p>
                    <p className="text-slate-300">{inc.summary}</p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-rose-500/20 text-rose-200 font-bold text-[10px]">
                    {inc.status}
                  </span>
                </div>
              ))
            )}
          </div>

          <div className="space-y-2">
            <h2 className="text-sm font-bold text-white">Auto-Dispatch Tickets</h2>
            <div className="grid md:grid-cols-2 gap-3">
              {tickets.map((t) => (
                <div key={t.id} className="p-4 rounded-xl bg-slate-900 border border-slate-800 text-xs space-y-1">
                  <div className="flex justify-between items-center">
                    <p className="font-bold text-white font-mono">
                      {t.ponPort}:{t.onuIndex} ({t.serialNo})
                    </p>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-bold text-[10px]">
                      {t.status}
                    </span>
                  </div>
                  <p className="text-slate-400">
                    {t.baselineRx ?? "N/A"} dBm → <strong className="text-rose-400">{t.currentRx ?? "N/A"} dBm</strong>
                  </p>
                  <p className="text-slate-300">{t.notes}</p>
                  {t.assignedTech && <p className="text-emerald-400">Tech: {t.assignedTech}</p>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}