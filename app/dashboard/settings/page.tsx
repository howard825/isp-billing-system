"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";

export default function SettingsPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  const [branchForm, setBranchForm] = useState({
    name: "",
    address: "",
    gcashNumber: "",
    dueReminderDays: "3",
    telegramBotToken: "",
    telegramChatId: "",
    smsGatewayUrl: "",
  });
  const [planForm, setPlanForm] = useState({ name: "", price: "", mikrotikProfile: "", branchId: "" });
  const [staffForm, setStaffForm] = useState({ name: "", email: "", password: "", role: "BRANCH_ADMIN", branchId: "" });

  const loadAll = async () => {
    const [br, pl, us] = await Promise.all([apiFetch("/api/branches"), apiFetch("/api/plans"), apiFetch("/api/users")]);
    if (Array.isArray(br)) setBranches(br);
    if (Array.isArray(pl)) setPlans(pl);
    if (Array.isArray(us)) setUsers(us);
  };

  useEffect(() => {
    loadAll();
  }, []);

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      {/* Branches + Telegram / SMS Settings */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-white text-sm">Branches & Alert Gateways</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/api/branches", { method: "POST", body: JSON.stringify(branchForm) });
            setBranchForm({
              name: "",
              address: "",
              gcashNumber: "",
              dueReminderDays: "3",
              telegramBotToken: "",
              telegramChatId: "",
              smsGatewayUrl: "",
            });
            loadAll();
          }}
          className="space-y-2.5"
        >
          <input
            required
            placeholder="Branch Name"
            value={branchForm.name}
            onChange={(e) => setBranchForm({ ...branchForm, name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            placeholder="Branch Address"
            value={branchForm.address}
            onChange={(e) => setBranchForm({ ...branchForm, address: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            placeholder="GCash Number"
            value={branchForm.gcashNumber}
            onChange={(e) => setBranchForm({ ...branchForm, gcashNumber: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            placeholder="Telegram Bot Token (Optional)"
            value={branchForm.telegramBotToken}
            onChange={(e) => setBranchForm({ ...branchForm, telegramBotToken: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
          />
          <input
            placeholder="Telegram Chat ID (Optional)"
            value={branchForm.telegramChatId}
            onChange={(e) => setBranchForm({ ...branchForm, telegramChatId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
          />
          <input
            placeholder="SMS Gateway Webhook URL (Optional)"
            value={branchForm.smsGatewayUrl}
            onChange={(e) => setBranchForm({ ...branchForm, smsGatewayUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
          />
          <button type="submit" className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
            + Save Branch
          </button>
        </form>

        <div className="space-y-2 pt-2">
          {branches.map((b) => (
            <div key={b.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
              <p className="font-bold text-white">{b.name}</p>
              <p className="text-slate-400">GCash: {b.gcashNumber || "N/A"}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Plans */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-white text-sm">Internet Plans (PPPoE Profiles)</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/api/plans", { method: "POST", body: JSON.stringify(planForm) });
            setPlanForm({ name: "", price: "", mikrotikProfile: "", branchId: "" });
            loadAll();
          }}
          className="space-y-2.5"
        >
          <input
            required
            placeholder="Plan Name (e.g. Unli Fiber 50Mbps)"
            value={planForm.name}
            onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Monthly Price (₱)"
            value={planForm.price}
            onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required
            placeholder="Exact MikroTik PPPoE Profile"
            value={planForm.mikrotikProfile}
            onChange={(e) => setPlanForm({ ...planForm, mikrotikProfile: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <select
            required
            value={planForm.branchId}
            onChange={(e) => setPlanForm({ ...planForm, branchId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Select Branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button type="submit" className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
            + Save Plan
          </button>
        </form>

        <div className="space-y-2 pt-2">
          {plans.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between text-xs">
              <span>
                {p.name} (₱{p.price})
              </span>
              <span className="font-mono text-emerald-400">{p.mikrotikProfile}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Staff Roles */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
        <h3 className="font-bold text-white text-sm">Staff & Role Permissions</h3>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await apiFetch("/api/users", { method: "POST", body: JSON.stringify(staffForm) });
            setStaffForm({ name: "", email: "", password: "", role: "BRANCH_ADMIN", branchId: "" });
            loadAll();
          }}
          className="space-y-2.5"
        >
          <input
            required
            placeholder="Full Name"
            value={staffForm.name}
            onChange={(e) => setStaffForm({ ...staffForm, name: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required
            type="email"
            placeholder="Email"
            value={staffForm.email}
            onChange={(e) => setStaffForm({ ...staffForm, email: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required
            type="password"
            placeholder="Password"
            value={staffForm.password}
            onChange={(e) => setStaffForm({ ...staffForm, password: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <select
            value={staffForm.role}
            onChange={(e) => setStaffForm({ ...staffForm, role: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="FULL_ADMIN">Full Admin</option>
            <option value="BRANCH_ADMIN">Branch Admin</option>
            <option value="STAFF">Collector / Staff</option>
          </select>
          <select
            value={staffForm.branchId}
            onChange={(e) => setStaffForm({ ...staffForm, branchId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Assigned Branch (Optional)</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <button type="submit" className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
            + Create Staff
          </button>
        </form>

        <div className="space-y-2 pt-2">
          {users.map((u) => (
            <div key={u.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between text-xs">
              <div>
                <p className="font-bold text-white">{u.name}</p>
                <p className="text-slate-400">{u.email}</p>
              </div>
              <span className="text-blue-400 font-semibold">{u.role}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}