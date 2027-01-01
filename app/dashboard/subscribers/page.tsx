"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import {
  Plus,
  Search,
  Power,
  UserCheck,
  Pencil,
  Trash2,
  Activity,
  RotateCcw,
  Calculator,
  RefreshCw,
  Wifi,
  WifiOff,
  Router,
  Smartphone,
  X,
} from "lucide-react";

function formatMikrotikLogout(raw?: string | null) {
  if (!raw) return "No logout record";
  // MikroTik format example: "dec/13/2026 16:09:20"
  const parts = raw.split(" ");
  if (parts.length === 2) {
    const [datePart, timePart] = parts;
    const [mon, day, year] = datePart.split("/");
    const parsed = new Date(`${mon} ${day}, ${year} ${timePart}`);
    if (!isNaN(parsed.getTime())) {
      return parsed.toLocaleString("en-US", {
        month: "short",
        day: "2-digit",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
    }
  }
  return raw;
}

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [routers, setRouters] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [connFilter, setConnFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [onuDiag, setOnuDiag] = useState<Record<string, any>>({});
  const [liveMap, setLiveMap] = useState<Record<string, any>>({});
  const [lastChecked, setLastChecked] = useState<string | null>(null);
  const [refreshingLive, setRefreshingLive] = useState(false);

  // Remote ONU WiFi & Connected Devices Modal
  const [wifiModalSub, setWifiModalSub] = useState<any>(null);
  const [wifiInfo, setWifiInfo] = useState<any>(null);
  const [wifiLoading, setWifiLoading] = useState(false);
  const [wifiError, setWifiError] = useState("");
  const [newSsid, setNewSsid] = useState("");
  const [newWifiPass, setNewWifiPass] = useState("");
  const [savingWifi, setSavingWifi] = useState(false);

  const emptyForm = {
    accountNumber: "",
    fullName: "",
    nickname: "",
    phone: "",
    address: "",
    coordinates: "",
    onuSerial: "",
    connectionType: "PPPoE",
    pppoeUsername: "",
    pppoePassword: "",
    billingDay: "15",
    branchId: "",
    planId: "",
    routerId: "",
    isFree: false,
    freeReason: "",
  };

  const [form, setForm] = useState(emptyForm);

  const refreshLiveStatus = async () => {
    setRefreshingLive(true);
    const res = await apiFetch("/api/subscribers/live-connection-status");
    setRefreshingLive(false);
    if (res?.statusMap) {
      setLiveMap(res.statusMap);
      setLastChecked(res.checkedAt);
    }
  };

  const loadAll = async () => {
    const [subs, apps, br, pl, rt] = await Promise.all([
      apiFetch("/api/subscribers"),
      apiFetch("/api/applications"),
      apiFetch("/api/branches"),
      apiFetch("/api/plans"),
      apiFetch("/api/routers"),
    ]);
    if (Array.isArray(subs)) setSubscribers(subs);
    if (Array.isArray(apps)) setApplications(apps);
    if (Array.isArray(br)) setBranches(br);
    if (Array.isArray(pl)) setPlans(pl);
    if (Array.isArray(rt)) setRouters(rt);
    refreshLiveStatus();
  };

  useEffect(() => {
    loadAll();
  }, []);

  const startEdit = (s: any) => {
    setEditingId(s.id);
    setForm({
      accountNumber: s.accountNumber || "",
      fullName: s.fullName || "",
      nickname: s.nickname || "",
      phone: s.phone || "",
      address: s.address || "",
      coordinates: s.coordinates || "",
      onuSerial: s.onuSerial || "",
      connectionType: s.connectionType || "PPPoE",
      pppoeUsername: s.pppoeUsername || "",
      pppoePassword: s.pppoePassword || "",
      billingDay: String(s.billingDay || 15),
      branchId: s.branchId || "",
      planId: s.planId || "",
      routerId: s.routerId || "",
      isFree: Boolean(s.isFree),
      freeReason: s.freeReason || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(emptyForm);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    const endpoint = editingId ? `/api/subscribers/${editingId}` : "/api/subscribers";
    const method = editingId ? "PUT" : "POST";

    const res = await apiFetch(endpoint, {
      method,
      body: JSON.stringify({
        ...form,
        billingDay: Number(form.billingDay) || 15,
        isFree: Boolean(form.isFree),
        freeReason: form.isFree ? form.freeReason : null,
      }),
    });

    setLoading(false);
    if (res.error) alert(res.error);
    else {
      cancelEdit();
      loadAll();
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete subscriber "${name}" from database and MikroTik?`)) return;
    const res = await apiFetch(`/api/subscribers/${id}`, { method: "DELETE" });
    if (res.error) alert(res.error);
    else loadAll();
  };

  const toggleStatus = async (id: string, current: string) => {
    const next = current === "ACTIVE" ? "DISCONNECTED" : "ACTIVE";
    const res = await apiFetch(`/api/subscribers/${id}/toggle-status`, {
      method: "POST",
      body: JSON.stringify({ status: next }),
    });
    if (res.error) alert(res.error);
    loadAll();
  };

  const generateProrated = async (id: string, name: string) => {
    if (!confirm(`Generate prorated first-month invoice for ${name} starting today?`)) return;
    const res = await apiFetch("/api/invoices/generate-prorated", {
      method: "POST",
      body: JSON.stringify({ subscriberId: id, installDate: new Date().toISOString() }),
    });
    if (res.error) alert(res.error);
    else alert(`Prorated Invoice Created: ${res.invoiceNumber} — ₱${res.amount}`);
  };

  const scheduleAdjustment = async (s: any) => {
    const raw = prompt(
      `Enter Scheduled Billing Adjustment (₱) for ${s.fullName} on next monthly bill:\n(Use negative for rebate/discount e.g. -200, or positive for add-on fee e.g. 150)`
    );
    if (raw === null || raw.trim() === "") return;
    const amount = Number(raw);
    if (isNaN(amount)) return alert("Invalid number.");
    const note = prompt("Reason / Note (e.g. Outage rebate, router fee):") || "";

    const res = await apiFetch(`/api/subscribers/${s.id}/schedule-adjustment`, {
      method: "POST",
      body: JSON.stringify({ amount, note }),
    });
    alert(res.message || res.error);
    loadAll();
  };

  const checkOnuSignal = async (id: string) => {
    setOnuDiag((p) => ({ ...p, [id]: { loading: true } }));
    const res = await apiFetch(`/api/subscribers/${id}/onu-diagnostics`);
    setOnuDiag((p) => ({ ...p, [id]: res }));
  };

  const rebootOnu = async (id: string) => {
    if (!confirm("Send remote reboot command to client ONU?")) return;
    const res = await apiFetch(`/api/subscribers/${id}/onu-reboot`, { method: "POST" });
    alert(res.message || res.error);
  };

  const openWifiModal = async (s: any) => {
    setWifiModalSub(s);
    setWifiInfo(null);
    setWifiError("");
    setNewSsid("");
    setNewWifiPass("");
    setWifiLoading(true);
    try {
      const res = await apiFetch(`/api/subscribers/${s.id}/onu-wifi-info`);
      if (res?.error) {
        setWifiError(res.error);
      } else {
        setWifiInfo(res);
        if (res?.ssid24) setNewSsid(res.ssid24);
      }
    } catch {
      setWifiError("Hindi ma-load ang ONU WiFi info.");
    } finally {
      setWifiLoading(false);
    }
  };

  const refreshWifiModal = () => {
    if (wifiModalSub) openWifiModal(wifiModalSub);
  };

  const handleSaveWifi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!wifiModalSub) return;
    setSavingWifi(true);
    try {
      const res = await apiFetch(`/api/subscribers/${wifiModalSub.id}/onu-wifi-update`, {
        method: "POST",
        body: JSON.stringify({
          ssid: newSsid.trim(),
          password: newWifiPass || undefined,
        }),
      });
      alert(res.message || res.error);
      if (!res.error) {
        setNewWifiPass("");
        refreshWifiModal();
      }
    } catch {
      alert("Hindi ma-update ang WiFi settings.");
    } finally {
      setSavingWifi(false);
    }
  };

  const prefillFromApplication = (app: any) => {
    setEditingId(null);
    setForm((prev) => ({
      ...prev,
      fullName: app.fullName,
      phone: app.phone,
      address: app.address,
      coordinates: app.coordinates || "",
      branchId: app.branchId,
      planId: app.planId,
    }));
    apiFetch(`/api/applications/${app.id}/status`, {
      method: "POST",
      body: JSON.stringify({ status: "APPROVED" }),
    }).then(loadAll);
  };

  const filtered = subscribers.filter((s) => {
    const matchesSearch =
      s.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      s.nickname?.toLowerCase().includes(search.toLowerCase()) ||
      s.accountNumber?.toLowerCase().includes(search.toLowerCase()) ||
      s.pppoeUsername?.toLowerCase().includes(search.toLowerCase());

    if (!matchesSearch) return false;
    if (connFilter === "ALL") return true;

    const live = liveMap[`${s.routerId}:${(s.pppoeUsername || "").toLowerCase()}`];
    if (connFilter === "ONLINE") return Boolean(live?.online);
    if (connFilter === "OFFLINE") return live && !live.online;
    return true;
  });

  return (
    <div className="space-y-6">
      {applications.filter((a) => a.status === "PENDING").length > 0 && (
        <div className="bg-slate-900 border border-purple-500/40 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-purple-300 text-sm flex items-center gap-2">
            <UserCheck className="w-4 h-4" /> Pending Online Applications
          </h2>
          <div className="grid md:grid-cols-2 gap-3">
            {applications
              .filter((a) => a.status === "PENDING")
              .map((app) => (
                <div key={app.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center gap-3">
                  <div className="text-xs">
                    <p className="font-bold text-white text-sm">{app.fullName}</p>
                    <p className="text-slate-400">{app.phone} • {app.address}</p>
                    <p className="text-emerald-400 mt-0.5">{app.branch?.name} — {app.plan?.name}</p>
                  </div>
                  <button onClick={() => prefillFromApplication(app)} className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shrink-0">
                    Approve & Fill Form
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        <form onSubmit={handleSubmit} className={`bg-slate-900 border rounded-2xl p-5 space-y-3 h-fit ${editingId ? "border-amber-500/60" : "border-slate-800"}`}>
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              {editingId ? <><Pencil className="w-4 h-4 text-amber-400" /> Edit Subscriber & Due Date</> : <><Plus className="w-4 h-4 text-emerald-400" /> Register Subscriber</>}
            </h3>
            {editingId && (
              <button type="button" onClick={cancelEdit} className="text-xs text-slate-400 hover:text-white">
                Cancel
              </button>
            )}
          </div>

          <input required placeholder="Account Number (e.g. RMS-0001)" value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input required placeholder="Full Name" value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input placeholder="Palayaw / Nickname" value={form.nickname} onChange={(e) => setForm({ ...form, nickname: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 uppercase block mb-1">Phone</label>
              <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
            </div>
            <div>
              <label className="text-[10px] text-emerald-400 uppercase font-semibold block mb-1">Due Day (1–31)</label>
              <input required type="number" min="1" max="31" value={form.billingDay} onChange={(e) => setForm({ ...form, billingDay: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-bold text-emerald-300" />
            </div>
          </div>

          {/* FREE / COMPLIMENTARY ACCOUNT TOGGLE */}
          <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.isFree)}
                onChange={(e) => setForm({ ...form, isFree: e.target.checked })}
                className="rounded border-slate-600"
              />
              <span className="font-semibold text-sky-400">
                Free / Complimentary Account (Exempt from Billing & Auto-Cut)
              </span>
            </label>
            {form.isFree && (
              <input
                placeholder="Reason / Note (e.g. Owner House, Staff, Barangay Hall)"
                value={form.freeReason}
                onChange={(e) => setForm({ ...form, freeReason: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-900 border border-slate-700 text-xs"
              />
            )}
          </div>

          <input required placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input placeholder="GPS (Lat, Lng)" value={form.coordinates} onChange={(e) => setForm({ ...form, coordinates: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
            <input placeholder="ONU Serial (GenieACS)" value={form.onuSerial} onChange={(e) => setForm({ ...form, onuSerial: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <input required placeholder="PPPoE Username" value={form.pppoeUsername} onChange={(e) => setForm({ ...form, pppoeUsername: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
            <input required placeholder="PPPoE Password" value={form.pppoePassword} onChange={(e) => setForm({ ...form, pppoePassword: e.target.value })} className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          </div>
          <select required value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm">
            <option value="">Select Branch</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <select required value={form.planId} onChange={(e) => setForm({ ...form, planId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm">
            <option value="">Select Plan</option>
            {plans.map((p) => <option key={p.id} value={p.id}>{p.name} — ₱{p.price}</option>)}
          </select>
          <select required value={form.routerId} onChange={(e) => setForm({ ...form, routerId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm">
            <option value="">Select MikroTik Router</option>
            {routers.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
          <button disabled={loading} type="submit" className={`w-full py-2.5 rounded-xl font-bold text-sm ${editingId ? "bg-amber-400 text-slate-950" : "bg-emerald-500 text-slate-950"}`}>
            {loading ? "Syncing..." : editingId ? "Update Subscriber & Sync" : "Save & Create PPPoE Secret"}
          </button>
        </form>

        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-500" />
              <input placeholder="Search Name, Palayaw, Account No, or PPPoE..." value={search} onChange={(e) => setSearch(e.target.value)} className="bg-transparent text-sm w-full focus:outline-none" />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={connFilter}
                onChange={(e) => setConnFilter(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-semibold text-slate-200"
              >
                <option value="ALL">All Status ({subscribers.length})</option>
                <option value="ONLINE">Online Only</option>
                <option value="OFFLINE">Offline Only</option>
              </select>

              <button
                onClick={refreshLiveStatus}
                disabled={refreshingLive}
                className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-emerald-400 flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${refreshingLive ? "animate-spin" : ""}`} />
                {refreshingLive ? "Checking..." : "Refresh Live"}
              </button>
            </div>
          </div>

          {lastChecked && (
            <p className="text-[11px] text-slate-400">
              Live MikroTik session status checked at{" "}
              <span className="text-slate-200 font-semibold">{new Date(lastChecked).toLocaleTimeString()}</span>
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-400 uppercase border-b border-slate-800">
                <tr>
                  <th className="py-3 px-2">Client</th>
                  <th className="py-3 px-2">Uptime / Last Logged Out</th>
                  <th className="py-3 px-2">Billing</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map((s) => {
                  const diag = onuDiag[s.id];
                  const live = liveMap[`${s.routerId}:${(s.pppoeUsername || "").toLowerCase()}`];
                  return (
                    <React.Fragment key={s.id}>
                      <tr className={editingId === s.id ? "bg-amber-500/10" : ""}>
                        <td className="py-3 px-2">
                          <p className="font-semibold text-white">
                            {s.fullName} {s.nickname && <span className="text-xs text-emerald-400">({s.nickname})</span>}
                            {s.isFree && (
                              <span
                                title={s.freeReason || "Free / Complimentary"}
                                className="ml-2 px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/30 text-[10px] font-bold uppercase"
                              >
                                FREE
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-400">
                            {s.accountNumber} • <span className="font-mono text-slate-300">{s.pppoeUsername}</span> •{" "}
                            {s.isFree ? (
                              <span className="text-sky-400 font-semibold">Exempt from Billing</span>
                            ) : (
                              <span className="text-emerald-400 font-semibold">Due: {s.billingDay}th</span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {s.plan?.name}
                            {s.onuSerial && <span className="ml-1.5 font-mono text-[10px] text-blue-400">[{s.onuSerial}]</span>}
                            {s.scheduledAdj !== 0 && s.scheduledAdj != null && (
                              <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[10px]">
                                Next Adj: {s.scheduledAdj > 0 ? `+₱${s.scheduledAdj}` : `-₱${Math.abs(s.scheduledAdj)}`}
                              </span>
                            )}
                          </p>
                        </td>
                        <td className="py-3 px-2 text-xs">
                          {!live ? (
                            <span className="text-slate-500">Checking router...</span>
                          ) : live.online ? (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold text-[11px]">
                                <Wifi className="w-3 h-3" /> Online
                              </span>
                              <p className="font-mono text-[11px] text-slate-300">Uptime: {live.uptime}</p>
                              {live.ipAddress && <p className="font-mono text-[10px] text-slate-500">{live.ipAddress}</p>}
                            </div>
                          ) : (
                            <div className="space-y-0.5">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 font-bold text-[11px]">
                                <WifiOff className="w-3 h-3" /> Offline
                              </span>
                              <p className="text-[10px] text-slate-400 font-semibold">Last Logged Out:</p>
                              <p className="text-[11px] text-slate-300 font-mono">
                                {formatMikrotikLogout(live.lastLoggedOut)}
                              </p>
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${s.status === "ACTIVE" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                            {s.status}
                          </span>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              onClick={async () => {
                                const amt = prompt(`Enter Advance Payment amount (₱) for ${s.fullName}:`);
                                if (!amt) return;
                                const res = await apiFetch(`/api/subscribers/${s.id}/advance-payment`, {
                                  method: "POST",
                                  body: JSON.stringify({ amount: Number(amt) }),
                                });
                                alert(res.message || res.error);
                                loadAll();
                              }}
                              title="Add Advance Payment Credit"
                              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-emerald-500/20 text-emerald-400 text-[10px] font-bold"
                            >
                              +₱{s.balance > 0 ? s.balance : "Adv"}
                            </button>
                            <button
                              onClick={() => scheduleAdjustment(s)}
                              title="Schedule Next Bill Rebate or Adjustment"
                              className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-amber-500/20 text-amber-300 text-[10px] font-bold"
                            >
                              Adj
                            </button>
                            <button onClick={() => generateProrated(s.id, s.fullName)} title="Generate Prorated First Bill" className="p-1.5 rounded-lg bg-slate-800 hover:bg-blue-500/20 hover:text-blue-300 text-slate-300">
                              <Calculator className="w-3.5 h-3.5" />
                            </button>
                            {s.onuSerial && (
                              <>
                                <button onClick={() => openWifiModal(s)} title="Manage WiFi, Password & Connected Devices" className="p-1.5 rounded-lg bg-slate-800 hover:bg-sky-500/20 hover:text-sky-300 text-slate-300">
                                  <Router className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => checkOnuSignal(s.id)} title="Check ONU Optical Signal" className="p-1.5 rounded-lg bg-slate-800 hover:bg-emerald-500/20 hover:text-emerald-300 text-slate-300">
                                  <Activity className="w-3.5 h-3.5" />
                                </button>
                                <button onClick={() => rebootOnu(s.id)} title="Remote Reboot ONU" className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300">
                                  <RotateCcw className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                            <button onClick={() => startEdit(s)} title="Edit Subscriber / Due Date" className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300">
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => toggleStatus(s.id, s.status)} className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${s.status === "ACTIVE" ? "bg-rose-500/20 text-rose-400" : "bg-emerald-500/20 text-emerald-400"}`}>
                              <Power className="w-3 h-3" />
                              {s.status === "ACTIVE" ? "Cut Off" : "Reconnect"}
                            </button>
                            <button onClick={() => handleDelete(s.id, s.fullName)} title="Delete Subscriber" className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                      {diag && !diag.loading && (
                        <tr className="bg-slate-950/80">
                          <td colSpan={4} className="px-3 py-2 text-xs font-mono">
                            {diag.error ? (
                              <span className="text-rose-400">ONU Error: {diag.error}</span>
                            ) : (
                              <span className="text-emerald-400">
                                ONU {diag.serial} ({diag.model}) • RX Optical Power: <strong>{diag.rxPower} dBm</strong> • Last Inform: {new Date(diag.lastInform).toLocaleString()}
                              </span>
                            )}
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* REMOTE ONU WIFI & CONNECTED DEVICES MODAL */}
      {wifiModalSub && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl p-6 space-y-5 shadow-2xl">
            <div className="flex items-start justify-between gap-3 border-b border-slate-800 pb-4">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Router className="w-4 h-4 text-sky-400" />
                  Remote ONU Control — {wifiModalSub.fullName}
                </h3>
                <p className="text-xs text-slate-400 font-mono mt-0.5">
                  {wifiModalSub.accountNumber} • SN: {wifiModalSub.onuSerial}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWifiModalSub(null)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {wifiLoading ? (
              <p className="text-xs text-slate-400 py-6 text-center">Loading ONU WiFi info & connected devices from GenieACS...</p>
            ) : wifiError ? (
              <div className="p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {wifiError}
              </div>
            ) : wifiInfo ? (
              <div className="grid md:grid-cols-2 gap-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      {wifiInfo.model} {wifiInfo.rxPower ? `• RX: ${wifiInfo.rxPower}` : ""}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">
                      <Smartphone className="w-3 h-3" /> {wifiInfo.connectedCount} Connected
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-56 overflow-y-auto">
                    {(wifiInfo.hosts || []).map((h: any, idx: number) => (
                      <div
                        key={`${h.mac}-${idx}`}
                        className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-xs"
                      >
                        <div>
                          <p className="font-semibold text-white">{h.name}</p>
                          <p className="text-[10px] text-slate-500 font-mono">{h.mac}</p>
                        </div>
                        <span className="font-mono text-[11px] text-slate-300">{h.ip}</span>
                      </div>
                    ))}
                    {(wifiInfo.hosts || []).length === 0 && (
                      <p className="text-xs text-slate-500">Walang active connected devices na na-detect.</p>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSaveWifi} className="space-y-3">
                  <p className="text-xs font-semibold text-slate-300">
                    Change WiFi Name / Password (2.4GHz)
                  </p>
                  <input
                    type="text"
                    placeholder="New WiFi Name (SSID)"
                    value={newSsid}
                    onChange={(e) => setNewSsid(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                  <input
                    type="password"
                    placeholder="New WiFi Password (min 8 chars)"
                    value={newWifiPass}
                    onChange={(e) => setNewWifiPass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                  <button
                    disabled={savingWifi}
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs disabled:opacity-50"
                  >
                    {savingWifi ? "Applying to ONU..." : "Save & Apply WiFi Settings"}
                  </button>

                  <div className="pt-2 border-t border-slate-800 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={refreshWifiModal}
                      className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Refresh
                    </button>
                    <button
                      type="button"
                      onClick={() => rebootOnu(wifiModalSub.id)}
                      className="px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reboot ONU
                    </button>
                  </div>
                </form>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}