"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Plus, Search, Power, UserCheck, Pencil, Trash2 } from "lucide-react";

export default function SubscribersPage() {
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [routers, setRouters] = useState<any[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const emptyForm = {
    accountNumber: "",
    fullName: "",
    nickname: "",
    phone: "",
    address: "",
    coordinates: "",
    connectionType: "PPPoE",
    pppoeUsername: "",
    pppoePassword: "",
    billingDay: "15",
    branchId: "",
    planId: "",
    routerId: "",
  };

  const [form, setForm] = useState(emptyForm);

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
      connectionType: s.connectionType || "PPPoE",
      pppoeUsername: s.pppoeUsername || "",
      pppoePassword: s.pppoePassword || "",
      billingDay: String(s.billingDay || 15),
      branchId: s.branchId || "",
      planId: s.planId || "",
      routerId: s.routerId || "",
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
      body: JSON.stringify({ ...form, billingDay: Number(form.billingDay) }),
    });

    setLoading(false);
    if (res.error) {
      alert(res.error);
    } else {
      cancelEdit();
      loadAll();
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Delete subscriber "${name}" from database?`)) return;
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

  const filtered = subscribers.filter(
    (s) =>
      s.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      s.nickname?.toLowerCase().includes(search.toLowerCase()) ||
      s.accountNumber?.toLowerCase().includes(search.toLowerCase()) ||
      s.pppoeUsername?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Pending Online Applications */}
      {applications.filter((a) => a.status === "PENDING").length > 0 && (
        <div className="bg-slate-900 border border-purple-500/40 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-purple-300 text-sm flex items-center gap-2">
            <UserCheck className="w-4 h-4" /> Pending Online Applications
          </h2>
          <div className="grid md:grid-cols-2 gap-3">
            {applications
              .filter((a) => a.status === "PENDING")
              .map((app) => (
                <div
                  key={app.id}
                  className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center gap-3"
                >
                  <div className="text-xs">
                    <p className="font-bold text-white text-sm">{app.fullName}</p>
                    <p className="text-slate-400">
                      {app.phone} • {app.address}
                    </p>
                    <p className="text-emerald-400 mt-0.5">
                      {app.branch?.name} — {app.plan?.name} {app.coordinates && `(${app.coordinates})`}
                    </p>
                  </div>
                  <button
                    onClick={() => prefillFromApplication(app)}
                    className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shrink-0"
                  >
                    Approve & Fill Form
                  </button>
                </div>
              ))}
          </div>
        </div>
      )}

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Add / Edit Subscriber Form */}
        <form
          onSubmit={handleSubmit}
          className={`bg-slate-900 border rounded-2xl p-5 space-y-3 h-fit ${
            editingId ? "border-amber-500/60" : "border-slate-800"
          }`}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              {editingId ? (
                <>
                  <Pencil className="w-4 h-4 text-amber-400" /> Edit Subscriber & Due Date
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 text-emerald-400" /> Register Subscriber
                </>
              )}
            </h3>
            {editingId && (
              <button type="button" onClick={cancelEdit} className="text-xs text-slate-400 hover:text-white">
                Cancel
              </button>
            )}
          </div>

          <input
            required
            placeholder="Account Number (e.g. RMS-0001)"
            value={form.accountNumber}
            onChange={(e) => setForm({ ...form, accountNumber: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required
            placeholder="Full Name"
            value={form.fullName}
            onChange={(e) => setForm({ ...form, fullName: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            placeholder="Palayaw / Nickname"
            value={form.nickname}
            onChange={(e) => setForm({ ...form, nickname: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 uppercase block mb-1">Phone</label>
              <input
                required
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="text-[10px] text-emerald-400 uppercase font-semibold block mb-1">
                Due Day (1–31)
              </label>
              <input
                required
                type="number"
                min="1"
                max="31"
                placeholder="Due Day (1-31)"
                value={form.billingDay}
                onChange={(e) => setForm({ ...form, billingDay: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-bold text-emerald-300"
              />
            </div>
          </div>
          <input
            required
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            placeholder="GPS Coordinates (Lat, Lng)"
            value={form.coordinates}
            onChange={(e) => setForm({ ...form, coordinates: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              placeholder="PPPoE Username"
              value={form.pppoeUsername}
              onChange={(e) => setForm({ ...form, pppoeUsername: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              placeholder="PPPoE Password"
              value={form.pppoePassword}
              onChange={(e) => setForm({ ...form, pppoePassword: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
          </div>
          <select
            required
            value={form.branchId}
            onChange={(e) => setForm({ ...form, branchId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Select Branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <select
            required
            value={form.planId}
            onChange={(e) => setForm({ ...form, planId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Select Plan</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — ₱{p.price}
              </option>
            ))}
          </select>
          <select
            required
            value={form.routerId}
            onChange={(e) => setForm({ ...form, routerId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Select MikroTik Router</option>
            {routers.map((r) => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
          <button
            disabled={loading}
            type="submit"
            className={`w-full py-2.5 rounded-xl font-bold text-sm ${
              editingId
                ? "bg-amber-400 hover:bg-amber-500 text-slate-950"
                : "bg-emerald-500 hover:bg-emerald-600 text-slate-950"
            }`}
          >
            {loading
              ? "Syncing to MikroTik..."
              : editingId
              ? "Update Subscriber & Sync"
              : "Save & Create PPPoE Secret"}
          </button>
        </form>

        {/* Subscribers Table */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
            <Search className="w-4 h-4 text-slate-500" />
            <input
              placeholder="Search Name, Palayaw, Account No, or PPPoE..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="bg-transparent text-sm w-full focus:outline-none"
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-xs text-slate-400 uppercase border-b border-slate-800">
                <tr>
                  <th className="py-3 px-2">Client</th>
                  <th className="py-3 px-2">PPPoE / Plan</th>
                  <th className="py-3 px-2">Status</th>
                  <th className="py-3 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map((s) => (
                  <tr key={s.id} className={editingId === s.id ? "bg-amber-500/10" : ""}>
                    <td className="py-3 px-2">
                      <p className="font-semibold text-white">
                        {s.fullName}{" "}
                        {s.nickname && <span className="text-xs text-emerald-400">({s.nickname})</span>}
                      </p>
                      <p className="text-xs text-slate-400">
                        {s.accountNumber} • <span className="text-emerald-400 font-semibold">Due: {s.billingDay}th</span>
                      </p>
                    </td>
                    <td className="py-3 px-2">
                      <p className="font-mono text-xs">{s.pppoeUsername}</p>
                      <p className="text-xs text-slate-400">{s.plan?.name}</p>
                    </td>
                    <td className="py-3 px-2">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-semibold ${
                          s.status === "ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "bg-rose-500/20 text-rose-400"
                        }`}
                      >
                        {s.status}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          onClick={() => startEdit(s)}
                          title="Edit Subscriber / Due Date"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-amber-500/20 hover:text-amber-300 text-slate-300"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => toggleStatus(s.id, s.status)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                            s.status === "ACTIVE"
                              ? "bg-rose-500/20 text-rose-400"
                              : "bg-emerald-500/20 text-emerald-400"
                          }`}
                        >
                          <Power className="w-3 h-3" />
                          {s.status === "ACTIVE" ? "Cut Off" : "Reconnect"}
                        </button>
                        <button
                          onClick={() => handleDelete(s.id, s.fullName)}
                          title="Delete Subscriber"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-500/20 hover:text-rose-400 text-slate-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}