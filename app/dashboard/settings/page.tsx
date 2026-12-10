"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Building2, Wifi, Users, Pencil } from "lucide-react";

export default function SettingsPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);

  const emptyBranch = {
    name: "",
    address: "",
    gcashNumber: "",
    dueReminderDays: "3",
    gracePeriodDays: "3",
    overdueProfile: "OVERDUE",
    telegramBotToken: "",
    telegramChatId: "",
    smsGatewayUrl: "",
    paymongoSecretKey: "",
    genieacsUrl: "",
  };

  const [branchForm, setBranchForm] = useState(emptyBranch);
  const [planForm, setPlanForm] = useState({ name: "", price: "", mikrotikProfile: "", branchId: "" });
  const [userForm, setUserForm] = useState({ name: "", email: "", password: "", role: "STAFF", branchId: "" });

  const loadAll = async () => {
    const [br, pl, us] = await Promise.all([
      apiFetch("/api/branches"),
      apiFetch("/api/plans"),
      apiFetch("/api/users"),
    ]);
    if (Array.isArray(br)) setBranches(br);
    if (Array.isArray(pl)) setPlans(pl);
    if (Array.isArray(us)) setUsers(us);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const startEditBranch = (b: any) => {
    setEditingBranchId(b.id);
    setBranchForm({
      name: b.name || "",
      address: b.address || "",
      gcashNumber: b.gcashNumber || "",
      dueReminderDays: String(b.dueReminderDays ?? 3),
      gracePeriodDays: String(b.gracePeriodDays ?? 3),
      overdueProfile: b.overdueProfile || "OVERDUE",
      telegramBotToken: b.telegramBotToken || "",
      telegramChatId: b.telegramChatId || "",
      smsGatewayUrl: b.smsGatewayUrl || "",
      paymongoSecretKey: b.paymongoSecretKey || "",
      genieacsUrl: b.genieacsUrl || "",
    });
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    const url = editingBranchId ? `/api/branches/${editingBranchId}` : "/api/branches";
    const method = editingBranchId ? "PUT" : "POST";
    await apiFetch(url, { method, body: JSON.stringify(branchForm) });
    setEditingBranchId(null);
    setBranchForm(emptyBranch);
    loadAll();
  };

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* BRANCHES & ENTERPRISE CONFIG */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Building2 className="w-4 h-4 text-emerald-400" />{" "}
            {editingBranchId ? "Edit Branch Settings" : "Create Branch"}
          </h3>
          {editingBranchId && (
            <button
              type="button"
              onClick={() => {
                setEditingBranchId(null);
                setBranchForm(emptyBranch);
              }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          )}
        </div>

        <form onSubmit={handleSaveBranch} className="space-y-2.5">
          <input required placeholder="Branch Name" value={branchForm.name} onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input placeholder="Branch Address" value={branchForm.address} onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input placeholder="GCash Number" value={branchForm.gcashNumber} onChange={(e) => setBranchForm({ ...branchForm, gcashNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="text-[10px] text-slate-400 uppercase block mb-1">Due Reminder (Days)</label>
              <input type="number" value={branchForm.dueReminderDays} onChange={(e) => setBranchForm({ ...branchForm, dueReminderDays: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
            </div>
            <div>
              <label className="text-[10px] text-amber-400 uppercase block mb-1">Grace Period (Days)</label>
              <input type="number" value={branchForm.gracePeriodDays} onChange={(e) => setBranchForm({ ...branchForm, gracePeriodDays: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
            </div>
          </div>

          <input placeholder="Overdue PPPoE Profile (default: OVERDUE)" value={branchForm.overdueProfile} onChange={(e) => setBranchForm({ ...branchForm, overdueProfile: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono" />
          <input placeholder="Telegram Bot Token" value={branchForm.telegramBotToken} onChange={(e) => setBranchForm({ ...branchForm, telegramBotToken: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
          <input placeholder="Telegram Chat ID" value={branchForm.telegramChatId} onChange={(e) => setBranchForm({ ...branchForm, telegramChatId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
          <input placeholder="SMS Gateway Webhook URL" value={branchForm.smsGatewayUrl} onChange={(e) => setBranchForm({ ...branchForm, smsGatewayUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
          <input type="password" placeholder="PayMongo Secret Key (sk_live_...)" value={branchForm.paymongoSecretKey} onChange={(e) => setBranchForm({ ...branchForm, paymongoSecretKey: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
          <input placeholder="GenieACS NBI URL (e.g. http://192.168.1.50:7557)" value={branchForm.genieacsUrl} onChange={(e) => setBranchForm({ ...branchForm, genieacsUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />

          <button type="submit" className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
            {editingBranchId ? "Update Branch Settings" : "+ Add Branch"}
          </button>
        </form>

        <div className="space-y-2 pt-2">
          {branches.map((b) => (
            <div key={b.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex justify-between items-start gap-2">
              <div>
                <p className="font-bold text-white">{b.name}</p>
                <p className="text-slate-400">GCash: {b.gcashNumber || "N/A"} • Grace: {b.gracePeriodDays ?? 3}d</p>
                <p className="text-emerald-400 mt-0.5">
                  Subs: {b._count?.subscribers} • Wall: {b.overdueProfile || "OVERDUE"}
                </p>
              </div>
              <button onClick={() => startEditBranch(b)} title="Edit Branch" className="p-1.5 rounded-lg bg-slate-900 hover:text-amber-300 text-slate-400">
                <Pencil className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* PLANS */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-white text-sm flex items-center gap-2">
          <Wifi className="w-4 h-4 text-blue-400" /> Internet Plans (MikroTik Profiles)
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/api/plans", { method: "POST", body: JSON.stringify(planForm) });
            setPlanForm({ name: "", price: "", mikrotikProfile: "", branchId: "" });
            loadAll();
          }}
          className="space-y-2.5"
        >
          <select required value={planForm.branchId} onChange={(e) => setPlanForm({ ...planForm, branchId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm">
            <option value="">Assign to Branch</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <input required placeholder="Plan Name (e.g. Fiber 50Mbps)" value={planForm.name} onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input required type="number" placeholder="Monthly Price (₱)" value={planForm.price} onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input required placeholder="Exact MikroTik PPPoE Profile Name" value={planForm.mikrotikProfile} onChange={(e) => setPlanForm({ ...planForm, mikrotikProfile: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm font-mono" />
          <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 text-white font-bold text-sm">+ Add Plan</button>
        </form>
        <div className="space-y-2 pt-2">
          {plans.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-white">{p.name} (₱{p.price})</p>
                <p className="text-slate-400 font-mono">Profile: {p.mikrotikProfile}</p>
              </div>
              <span className="text-slate-500">{p.branch?.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* STAFF */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-white text-sm flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-400" /> Staff Accounts & RBAC Roles
        </h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/api/users", { method: "POST", body: JSON.stringify(userForm) });
            setUserForm({ name: "", email: "", password: "", role: "STAFF", branchId: "" });
            loadAll();
          }}
          className="space-y-2.5"
        >
          <input required placeholder="Staff Name" value={userForm.name} onChange={(e) => setUserForm({ ...userForm, name: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input required type="email" placeholder="Staff Email" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <input required type="password" placeholder="Password" value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm" />
          <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm">
            <option value="STAFF">Staff / Collector</option>
            <option value="BRANCH_ADMIN">Branch Admin</option>
            <option value="FULL_ADMIN">Full Admin</option>
          </select>
          <select value={userForm.branchId} onChange={(e) => setUserForm({ ...userForm, branchId: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm">
            <option value="">All Branches (Global)</option>
            {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <button type="submit" className="w-full py-2 rounded-xl bg-purple-600 text-white font-bold text-sm">+ Add Staff</button>
        </form>
        <div className="space-y-2 pt-2">
          {users.map((u) => (
            <div key={u.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-xs">
              <div>
                <p className="font-bold text-white">{u.name}</p>
                <p className="text-slate-400">{u.email}</p>
              </div>
              <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold">{u.role}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}