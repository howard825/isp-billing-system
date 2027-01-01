"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Terminal, Package, Network, Pencil, Trash2, RefreshCw, ShieldAlert, Copy, Check } from "lucide-react";

const MIKROTIK_SCRIPT = `/ppp profile add name="OVERDUE" address-list="OVERDUE_CLIENTS" rate-limit="64k/64k" comment="RMS Billing Overdue"
/ip firewall address-list
add list="ALLOWED_PORTAL" address=swifftnet.site comment="RMS Billing Portal"
add list="ALLOWED_PORTAL" address=billing-api.swifftnet.site comment="RMS Billing API"
/ip firewall filter
add chain=forward src-address-list="OVERDUE_CLIENTS" dst-address-list="ALLOWED_PORTAL" action=accept place-before=0 comment="RMS: Allow Billing Portal"
add chain=forward src-address-list="OVERDUE_CLIENTS" protocol=udp dst-port=53 action=accept place-before=1 comment="RMS: Allow DNS for Overdue"
add chain=forward src-address-list="OVERDUE_CLIENTS" action=drop place-before=2 comment="RMS: Block Internet for Overdue Clients"
/ip firewall nat
add chain=dstnat src-address-list="OVERDUE_CLIENTS" dst-address-list="!ALLOWED_PORTAL" protocol=tcp dst-port=80 action=redirect to-ports=8080 comment="RMS: Popup Notice for Overdue"
add chain=dstnat src-address-list="REMINDER_CLIENTS" dst-address-list="!ALLOWED_PORTAL" protocol=tcp dst-port=80 action=redirect to-ports=8080 comment="RMS: Popup Notice for 3-Day Reminder"
add chain=dstnat src-address-list="AUTO_OUTAGE" dst-address-list="!ALLOWED_PORTAL" protocol=tcp dst-port=80 action=redirect to-ports=8080 comment="RMS: Auto Outage Advisory"
/ip proxy set enabled=yes port=8080
/ip proxy access
add dst-host=* action=deny redirect-to="www.swifftnet.site/notice"`;

export default function NetworkOpsPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [routers, setRouters] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [ponNodes, setPonNodes] = useState<any[]>([]);
  const [testData, setTestData] = useState<Record<string, any>>({});
  const [secretsData, setSecretsData] = useState<Record<string, any[]>>({});
  const [floatingData, setFloatingData] = useState<Record<string, any[]>>({});
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingProfilesId, setSyncingProfilesId] = useState<string | null>(null);
  const [provisioningId, setProvisioningId] = useState<string | null>(null);
  const [copiedScript, setCopiedScript] = useState(false);

  const [editingRouterId, setEditingRouterId] = useState<string | null>(null);
  const [routerForm, setRouterForm] = useState({ name: "", ipAddress: "", apiPort: "8728", username: "admin", password: "", branchId: "" });
  const [invForm, setInvForm] = useState({ branchId: "", itemName: "", category: "ONU/Modem", quantity: "", unit: "pcs" });
  const [ponForm, setPonForm] = useState({ branchId: "", name: "", type: "NAP Box", portsTotal: "8", portsUsed: "0", coordinates: "" });

  const loadAll = async () => {
    const [br, rt, inv, pon] = await Promise.all([
      apiFetch("/api/branches"),
      apiFetch("/api/routers"),
      apiFetch("/api/inventory"),
      apiFetch("/api/pon"),
    ]);
    if (Array.isArray(br)) setBranches(br);
    if (Array.isArray(rt)) setRouters(rt);
    if (Array.isArray(inv)) setInventory(inv);
    if (Array.isArray(pon)) setPonNodes(pon);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const startEditRouter = (r: any) => {
    setEditingRouterId(r.id);
    setRouterForm({
      name: r.name,
      ipAddress: r.ipAddress,
      apiPort: String(r.apiPort || 8728),
      username: r.username,
      password: "",
      branchId: r.branchId,
    });
  };

  const cancelEditRouter = () => {
    setEditingRouterId(null);
    setRouterForm({ name: "", ipAddress: "", apiPort: "8728", username: "admin", password: "", branchId: "" });
  };

  const handleSaveRouter = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = editingRouterId
      ? await apiFetch(`/api/routers/${editingRouterId}`, { method: "PUT", body: JSON.stringify(routerForm) })
      : await apiFetch("/api/routers", { method: "POST", body: JSON.stringify(routerForm) });
    if (res?.error) alert(res.error);
    cancelEditRouter();
    loadAll();
  };

  const handleDeleteRouter = async (id: string, name: string) => {
    if (!confirm(`Delete router "${name}"?`)) return;
    const res = await apiFetch(`/api/routers/${id}`, { method: "DELETE" });
    if (res.error) alert(res.error);
    else loadAll();
  };

  const testRouter = async (id: string) => {
    setTestData((p) => ({ ...p, [id]: { loading: true } }));
    const res = await apiFetch(`/api/routers/${id}/status`);
    setTestData((p) => ({ ...p, [id]: res }));
  };

  const pullSecrets = async (id: string) => {
    const res = await apiFetch(`/api/routers/${id}/secrets`);
    if (Array.isArray(res)) setSecretsData((p) => ({ ...p, [id]: res }));
    else alert(res.error);
  };

  const auditFloating = async (id: string) => {
    const res = await apiFetch(`/api/routers/${id}/floating-clients`);
    if (Array.isArray(res)) setFloatingData((p) => ({ ...p, [id]: res }));
    else alert(res.error);
  };

  const syncSubscribers = async (id: string) => {
    setSyncingId(id);
    const res = await apiFetch(`/api/routers/${id}/sync-subscribers`, { method: "POST" });
    setSyncingId(null);
    alert(res.message || res.error);
  };

  const syncProfiles = async (id: string) => {
    setSyncingProfilesId(id);
    const res = await apiFetch(`/api/routers/${id}/sync-profiles`, { method: "POST" });
    setSyncingProfilesId(null);
    alert(res.message || res.error);
  };

  const provisionWalledGarden = async (id: string) => {
    setProvisioningId(id);
    const res = await apiFetch(`/api/routers/${id}/provision-walled-garden`, { method: "POST" });
    setProvisioningId(null);
    alert(res.message || res.error);
  };

  const copyScript = () => {
    navigator.clipboard.writeText(MIKROTIK_SCRIPT);
    setCopiedScript(true);
    setTimeout(() => setCopiedScript(false), 2000);
  };

  return (
    <div className="space-y-8">
      {/* SECTION 1: MIKROTIK ROUTERS & LIVE INTERFACES */}
      <div className="grid md:grid-cols-3 gap-6">
        <form
          onSubmit={handleSaveRouter}
          className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm">
              {editingRouterId ? "Edit MikroTik Router" : "Add MikroTik Router"}
            </h3>
            {editingRouterId && (
              <button type="button" onClick={cancelEditRouter} className="text-xs text-slate-400 hover:text-white">
                Cancel
              </button>
            )}
          </div>
          <input
            required
            placeholder="Router Name"
            value={routerForm.name}
            onChange={(e) => setRouterForm({ ...routerForm, name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <div className="grid grid-cols-3 gap-2">
            <input
              required
              placeholder="IP Address (e.g. 192.168.89.9)"
              value={routerForm.ipAddress}
              onChange={(e) => setRouterForm({ ...routerForm, ipAddress: e.target.value })}
              className="col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              placeholder="Port"
              value={routerForm.apiPort}
              onChange={(e) => setRouterForm({ ...routerForm, apiPort: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
          </div>
          <input
            required
            placeholder="API Username"
            value={routerForm.username}
            onChange={(e) => setRouterForm({ ...routerForm, username: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required={!editingRouterId}
            type="password"
            placeholder={editingRouterId ? "New Password (leave blank to keep)" : "API Password"}
            value={routerForm.password}
            onChange={(e) => setRouterForm({ ...routerForm, password: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <select
            required
            value={routerForm.branchId}
            onChange={(e) => setRouterForm({ ...routerForm, branchId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Assign Branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
            {editingRouterId ? "Update Router" : "Bind Router"}
          </button>
        </form>

        <div className="md:col-span-2 space-y-4">
          {routers.map((r) => {
            const st = testData[r.id];
            const sec = secretsData[r.id];
            return (
              <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <div>
                    <h4 className="font-bold text-white">{r.name}</h4>
                    <p className="text-xs text-slate-400 font-mono">
                      {r.ipAddress}:{r.apiPort} • {r.branch?.name}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      onClick={() => testRouter(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1"
                    >
                      <Terminal className="w-3.5 h-3.5" /> Live Status
                    </button>
                    <button
                      onClick={() => syncProfiles(r.id)}
                      disabled={syncingProfilesId === r.id}
                      className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingProfilesId === r.id ? "animate-spin" : ""}`} />
                      {syncingProfilesId === r.id ? "Syncing..." : "Sync Profiles"}
                    </button>
                    <button
                      onClick={() => syncSubscribers(r.id)}
                      disabled={syncingId === r.id}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold flex items-center gap-1"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${syncingId === r.id ? "animate-spin" : ""}`} />
                      {syncingId === r.id ? "Syncing..." : "Sync Clients"}
                    </button>
                    <button
                      onClick={async () => {
                        if (!confirm(`Restore all saved PPPoE secrets from database to ${r.name}?`)) return;
                        const res = await apiFetch(`/api/routers/${r.id}/restore-secrets`, { method: "POST" });
                        alert(res.message || res.error);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-blue-300"
                    >
                      Restore Secrets
                    </button>
                    <button
                      onClick={() => provisionWalledGarden(r.id)}
                      disabled={provisioningId === r.id}
                      className="px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 text-xs font-semibold flex items-center gap-1"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" />
                      {provisioningId === r.id ? "Applying..." : "Auto-Setup Overdue Wall"}
                    </button>
                    <button
                      onClick={() => pullSecrets(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold"
                    >
                      Read Secrets
                    </button>
                    <button
                      onClick={() => auditFloating(r.id)}
                      className="px-3 py-1.5 rounded-lg bg-purple-600/20 hover:bg-purple-600/30 border border-purple-500/40 text-purple-300 text-xs font-semibold"
                    >
                      Audit Floating
                    </button>
                    <button
                      onClick={() => startEditRouter(r)}
                      title="Edit Router"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => handleDeleteRouter(r.id, r.name)}
                      title="Delete Router"
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-300"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {st && !st.loading && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
                    <p className={st.online ? "text-emerald-400 font-bold" : "text-rose-400"}>
                      {st.online
                        ? `ONLINE • Active PPPoE: ${st.activeSessionsCount} • CPU: ${st.cpuLoad}% • Uptime: ${st.uptime}`
                        : `OFFLINE • ${st.error || "Check IP, API port 8728, or firewall rules"}`}
                    </p>
                    {st.interfaces && (
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                        {st.interfaces.map((iface: any) => (
                          <div key={iface.name} className="p-2 rounded bg-slate-900 border border-slate-800 font-mono">
                            <p className="text-white font-bold">{iface.name}</p>
                            <p className="text-[10px] text-slate-400">
                              RX: {(Number(iface.rxByte) / 1048576).toFixed(1)} MB
                            </p>
                            <p className="text-[10px] text-slate-400">
                              TX: {(Number(iface.txByte) / 1048576).toFixed(1)} MB
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {sec && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <p className="font-bold text-emerald-400 mb-1">
                      Backed Up {sec.length} PPPoE Secrets from Router:
                    </p>
                    <div className="max-h-32 overflow-y-auto font-mono text-slate-300 space-y-1">
                      {sec.map((s: any, idx: number) => (
                        <div key={idx}>
                          {s.name} (Profile: {s.profile})
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {floatingData[r.id] && (
                  <div className="p-3 rounded-xl bg-slate-950 border border-purple-500/30 text-xs space-y-2">
                    <p className="font-bold text-purple-300">
                      Unbilled Floating PPPoE Clients on MikroTik ({floatingData[r.id].length}):
                    </p>
                    {floatingData[r.id].length === 0 ? (
                      <p className="text-slate-400">
                        Lahat ng PPPoE secrets sa router na ito ay naka-register na sa billing.
                      </p>
                    ) : (
                      <div className="max-h-40 overflow-y-auto space-y-1.5">
                        {floatingData[r.id].map((fc: any) => (
                          <div key={fc.name} className="flex items-center justify-between bg-slate-900 px-2.5 py-1.5 rounded-lg">
                            <span className="font-mono text-slate-200">
                              {fc.name} ({fc.profile}) {fc.isOnline ? "• ONLINE" : ""}
                            </span>
                            <button
                              onClick={async () => {
                                const res = await apiFetch(`/api/routers/${r.id}/import-single`, {
                                  method: "POST",
                                  body: JSON.stringify(fc),
                                });
                                alert(res.message || res.error);
                                auditFloating(r.id);
                              }}
                              className="px-2.5 py-1 rounded bg-emerald-500 text-slate-950 font-bold text-[11px]"
                            >
                              + Import
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Self-Service MikroTik Walled Garden Setup Script Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-white text-sm">
                  MikroTik Overdue Walled Garden Script (Optional Manual Setup)
                </h4>
                <p className="text-xs text-slate-400">
                  Pindutin ang <strong>Auto-Setup Overdue Wall</strong> sa router card sa itaas, o i-copy at i-paste ito sa Winbox New Terminal para makapag-GCash pa rin ang overdue clients:
                </p>
              </div>
              <button
                onClick={copyScript}
                className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold flex items-center gap-1.5 text-emerald-400"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                {copiedScript ? "Copied!" : "Copy Script"}
              </button>
            </div>
            <pre className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto leading-relaxed">
              {MIKROTIK_SCRIPT}
            </pre>
          </div>

          {/* Captive Portal Pop-up Broadcast Control Box */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-bold text-white text-sm">Push Captive Portal Pop-up to Subscribers</h4>
                <p className="text-xs text-slate-400">
                  Automatic ang 3-Day Due Reminder, Overdue Cut-off, at Upstream Outage/High-Ping alerts. Gamitin ito para sa manual promos o maintenance advisories:
                </p>
              </div>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                const routerId = String(fd.get("routerId") || "");
                if (!routerId) return alert("Pumili muna ng router.");
                const res = await apiFetch(`/api/routers/${routerId}/broadcast-popup`, {
                  method: "POST",
                  body: JSON.stringify({
                    popupType: fd.get("popupType"),
                    title: fd.get("title"),
                    message: fd.get("message"),
                    targetAccount: fd.get("targetAccount") || null,
                  }),
                });
                alert(res.message || res.error);
              }}
              className="grid md:grid-cols-4 gap-3"
            >
              <select
                name="routerId"
                required
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="">Select Target Router</option>
                {routers.map((r: any) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <select
                name="popupType"
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="MAINTENANCE">Scheduled Maintenance</option>
                <option value="OUTAGE">Line / Fiber Outage Advisory</option>
                <option value="PROMO">Plan Upgrade / Referral Promo</option>
                <option value="WELCOME">New Client Welcome Guide</option>
                <option value="ABUSE">Bandwidth / P2P Abuse Warning</option>
              </select>

              <input
                name="targetAccount"
                placeholder="PPPoE User (Blank = All Active)"
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />

              <input
                name="title"
                required
                placeholder="Pop-up Title (e.g. Fiber Maintenance)"
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />

              <input
                name="message"
                required
                placeholder="Message to display on client phone/browser..."
                className="md:col-span-3 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />

              <button
                type="submit"
                className="py-2 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
              >
                Push Pop-up Now
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* SECTION 2: INVENTORY & PON COVERAGE */}
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Package className="w-4 h-4 text-emerald-400" /> Branch Equipment Inventory
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch("/api/inventory", { method: "POST", body: JSON.stringify(invForm) });
              setInvForm({ branchId: "", itemName: "", category: "ONU/Modem", quantity: "", unit: "pcs" });
              loadAll();
            }}
            className="grid grid-cols-2 gap-2"
          >
            <select
              required
              value={invForm.branchId}
              onChange={(e) => setInvForm({ ...invForm, branchId: e.target.value })}
              className="col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            >
              <option value="">Select Branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Item Name (e.g. XPON Dual Band ONU)"
              value={invForm.itemName}
              onChange={(e) => setInvForm({ ...invForm, itemName: e.target.value })}
              className="col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              type="number"
              placeholder="Quantity"
              value={invForm.quantity}
              onChange={(e) => setInvForm({ ...invForm, quantity: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              placeholder="Unit (pcs / meters)"
              value={invForm.unit}
              onChange={(e) => setInvForm({ ...invForm, unit: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <button type="submit" className="col-span-2 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
              + Add Stock
            </button>
          </form>

          <div className="space-y-2">
            {inventory.map((i) => (
              <div key={i.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between text-xs">
                <div>
                  <p className="font-bold text-white">{i.itemName}</p>
                  <p className="text-slate-400">{i.branch?.name}</p>
                </div>
                <span className="font-bold text-emerald-400">
                  {i.quantity} {i.unit}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Network className="w-4 h-4 text-blue-400" /> PON Management & NAP Coverage
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch("/api/pon", { method: "POST", body: JSON.stringify(ponForm) });
              setPonForm({ branchId: "", name: "", type: "NAP Box", portsTotal: "8", portsUsed: "0", coordinates: "" });
              loadAll();
            }}
            className="grid grid-cols-2 gap-2"
          >
            <select
              required
              value={ponForm.branchId}
              onChange={(e) => setPonForm({ ...ponForm, branchId: e.target.value })}
              className="col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            >
              <option value="">Select Branch</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Node Name (e.g. NAP-04 Centro)"
              value={ponForm.name}
              onChange={(e) => setPonForm({ ...ponForm, name: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <select
              value={ponForm.type}
              onChange={(e) => setPonForm({ ...ponForm, type: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            >
              <option value="NAP Box">NAP Box</option>
              <option value="OLT">OLT Chassis</option>
              <option value="Splitter">Optical Splitter</option>
            </select>
            <input
              required
              type="number"
              placeholder="Total Ports (e.g. 8)"
              value={ponForm.portsTotal}
              onChange={(e) => setPonForm({ ...ponForm, portsTotal: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              type="number"
              placeholder="Used Ports"
              value={ponForm.portsUsed}
              onChange={(e) => setPonForm({ ...ponForm, portsUsed: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              placeholder="GPS Coordinates (Lat, Lng)"
              value={ponForm.coordinates}
              onChange={(e) => setPonForm({ ...ponForm, coordinates: e.target.value })}
              className="col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono"
            />
            <button type="submit" className="col-span-2 py-2 rounded-xl bg-blue-600 text-white font-bold text-sm">
              + Add PON Node
            </button>
          </form>

          <div className="space-y-2">
            {ponNodes.map((n) => (
              <div key={n.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between text-xs">
                <div>
                  <p className="font-bold text-white">
                    {n.name} ({n.type})
                  </p>
                  <p className="text-slate-400">
                    {n.branch?.name} {n.coordinates && `• Pin: ${n.coordinates}`}
                  </p>
                </div>
                <span className="font-bold text-blue-400">
                  {n.portsUsed}/{n.portsTotal} Ports
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}