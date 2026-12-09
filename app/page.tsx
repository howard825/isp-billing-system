"use client";

import React, { useState, useEffect } from "react";
import {
  Wifi,
  Users,
  CreditCard,
  Router as RouterIcon,
  Activity,
  Search,
  CheckCircle2,
  XCircle,
  LayoutDashboard,
  ShieldCheck,
  RefreshCw,
  Plus,
  Building2,
  Layers,
  Power,
  Terminal,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:1983";

export default function MCFGBillingApp() {
  const [view, setView] = useState<"landing" | "admin" | "portal">("landing");
  const [adminTab, setAdminTab] = useState<"overview" | "subscribers" | "routers" | "setup">("overview");
  const [backendOnline, setBackendOnline] = useState<boolean | null>(null);

  // Client Portal States
  const [accountNo, setAccountNo] = useState("");
  const [portalData, setPortalData] = useState<any>(null);
  const [portalError, setPortalError] = useState("");
  const [loadingPortal, setLoadingPortal] = useState(false);

  // Admin Data States
  const [stats, setStats] = useState<any>({
    totalSubscribers: 0,
    activeSubscribers: 0,
    disconnectedSubscribers: 0,
    paidInvoices: 0,
    routers: [],
  });
  const [branches, setBranches] = useState<any[]>([]);
  const [routers, setRouters] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [routerTestResult, setRouterTestResult] = useState<Record<string, any>>({});

  // Forms State
  const [branchForm, setBranchForm] = useState({ name: "", address: "", gcashNumber: "", dueReminderDays: "3" });
  const [routerForm, setRouterForm] = useState({ name: "", ipAddress: "", apiPort: "8728", username: "admin", password: "", branchId: "" });
  const [planForm, setPlanForm] = useState({ name: "", price: "", mikrotikProfile: "", branchId: "" });
  const [subForm, setSubForm] = useState({
    accountNumber: "",
    fullName: "",
    nickname: "",
    phone: "",
    address: "",
    connectionType: "PPPoE",
    pppoeUsername: "",
    pppoePassword: "",
    billingDay: "15",
    branchId: "",
    planId: "",
    routerId: "",
  });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetch(`${API_URL}/api/health`)
      .then((res) => res.json())
      .then((data) => setBackendOnline(data.status === "OK"))
      .catch(() => setBackendOnline(false));
  }, []);

  const loadAllAdminData = async () => {
    try {
      const [dashRes, branchRes, routerRes, planRes, subRes] = await Promise.all([
        fetch(`${API_URL}/api/dashboard`),
        fetch(`${API_URL}/api/branches`),
        fetch(`${API_URL}/api/routers`),
        fetch(`${API_URL}/api/plans`),
        fetch(`${API_URL}/api/subscribers`),
      ]);
      const [dash, br, rt, pl, sb] = await Promise.all([
        dashRes.json(),
        branchRes.json(),
        routerRes.json(),
        planRes.json(),
        subRes.json(),
      ]);
      if (!dash.error) setStats(dash);
      if (Array.isArray(br)) setBranches(br);
      if (Array.isArray(rt)) setRouters(rt);
      if (Array.isArray(pl)) setPlans(pl);
      if (Array.isArray(sb)) setSubscribers(sb);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (view === "admin") {
      loadAllAdminData();
    }
  }, [view]);

  // Handlers
  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await fetch(`${API_URL}/api/branches`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(branchForm),
    });
    setBranchForm({ name: "", address: "", gcashNumber: "", dueReminderDays: "3" });
    await loadAllAdminData();
    setSubmitting(false);
  };

  const handleCreateRouter = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await fetch(`${API_URL}/api/routers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(routerForm),
    });
    setRouterForm({ name: "", ipAddress: "", apiPort: "8728", username: "admin", password: "", branchId: "" });
    await loadAllAdminData();
    setSubmitting(false);
  };

  const handleTestRouter = async (routerId: string) => {
    setRouterTestResult((prev) => ({ ...prev, [routerId]: { loading: true } }));
    try {
      const res = await fetch(`${API_URL}/api/routers/${routerId}/status`);
      const data = await res.json();
      setRouterTestResult((prev) => ({ ...prev, [routerId]: data }));
      await loadAllAdminData();
    } catch (err: any) {
      setRouterTestResult((prev) => ({ ...prev, [routerId]: { online: false, error: err.message } }));
    }
  };

  const handleCreatePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    await fetch(`${API_URL}/api/plans`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(planForm),
    });
    setPlanForm({ name: "", price: "", mikrotikProfile: "", branchId: "" });
    await loadAllAdminData();
    setSubmitting(false);
  };

  const handleCreateSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch(`${API_URL}/api/subscribers`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...subForm, billingDay: Number(subForm.billingDay) }),
    });
    const data = await res.json();
    if (data.error) {
      alert("Error: " + data.error);
    } else {
      setSubForm({
        accountNumber: "",
        fullName: "",
        nickname: "",
        phone: "",
        address: "",
        connectionType: "PPPoE",
        pppoeUsername: "",
        pppoePassword: "",
        billingDay: "15",
        branchId: "",
        planId: "",
        routerId: "",
      });
      await loadAllAdminData();
    }
    setSubmitting(false);
  };

  const handleToggleSubStatus = async (subId: string, currentStatus: string) => {
    const nextStatus = currentStatus === "ACTIVE" ? "DISCONNECTED" : "ACTIVE";
    const res = await fetch(`${API_URL}/api/subscribers/${subId}/toggle-status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    const data = await res.json();
    if (data.error) alert("MikroTik Error: " + data.error);
    await loadAllAdminData();
  };

  const handlePortalSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accountNo.trim()) return;
    setLoadingPortal(true);
    setPortalError("");
    setPortalData(null);
    try {
      const res = await fetch(`${API_URL}/api/portal/${accountNo.trim()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Account not found");
      setPortalData(data);
    } catch (err: any) {
      setPortalError(err.message);
    } finally {
      setLoadingPortal(false);
    }
  };

  const filteredSubs = subscribers.filter(
    (s) =>
      s.fullName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.nickname?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.accountNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.pppoeUsername?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {/* Top Navbar */}
      <nav className="border-b border-slate-800 bg-slate-900/80 backdrop-blur sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <div onClick={() => setView("landing")} className="flex items-center gap-2.5 cursor-pointer">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
              <Wifi className="w-5 h-5" />
            </div>
            <span className="font-bold text-lg tracking-tight text-white">
              MCFG <span className="text-emerald-400">BILLING</span>
            </span>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700">
            <span
              className={`w-2 h-2 rounded-full ${
                backendOnline === true
                  ? "bg-emerald-400 animate-pulse"
                  : backendOnline === false
                  ? "bg-rose-500"
                  : "bg-amber-400"
              }`}
            />
            <span className="text-slate-300">
              Local PC Backend: {backendOnline === true ? "Connected" : backendOnline === false ? "Offline" : "Checking..."}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setView("landing")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                view === "landing" ? "bg-slate-800 text-white" : "text-slate-400 hover:text-white"
              }`}
            >
              Home
            </button>
            <button
              onClick={() => setView("portal")}
              className={`px-3 py-1.5 rounded-lg text-sm font-medium transition ${
                view === "portal" ? "bg-emerald-600 text-white" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              Client Portal
            </button>
            <button
              onClick={() => setView("admin")}
              className={`px-3.5 py-1.5 rounded-lg text-sm font-medium flex items-center gap-1.5 transition ${
                view === "admin" ? "bg-blue-600 text-white" : "bg-slate-800 text-slate-200 hover:bg-slate-700"
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              Admin Workspace
            </button>
          </div>
        </div>
      </nav>

      {/* LANDING PAGE */}
      {view === "landing" && (
        <main className="max-w-7xl mx-auto px-4 py-16">
          <div className="text-center max-w-3xl mx-auto space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
              <ShieldCheck className="w-4 h-4" />
              Billing and network operations in one place
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold tracking-tight text-white">
              Network Made <span className="text-emerald-400">Simple.</span>
            </h1>
            <p className="text-slate-400 text-lg">
              Manage subscribers, monthly bills, payments, branches, and MikroTik PPPoE connections from one secure workspace.
            </p>
            <form
              onSubmit={(e) => {
                setView("portal");
                handlePortalSearch(e);
              }}
              className="max-w-md mx-auto pt-4 flex gap-2"
            >
              <input
                type="text"
                placeholder="Enter Account Number (e.g. MCFG-0001)"
                value={accountNo}
                onChange={(e) => setAccountNo(e.target.value)}
                className="flex-1 px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                className="px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold transition flex items-center gap-2"
              >
                <Search className="w-4 h-4" />
                Check Bill
              </button>
            </form>
          </div>
        </main>
      )}

      {/* CLIENT PORTAL */}
      {view === "portal" && (
        <main className="max-w-3xl mx-auto px-4 py-12">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
            <h2 className="text-2xl font-bold text-white mb-2">Subscriber Self-Service Portal</h2>
            <p className="text-slate-400 text-sm mb-6">
              Ilagay ang iyong Account Number para makita ang current balance at due date.
            </p>
            <form onSubmit={handlePortalSearch} className="flex gap-2 mb-6">
              <input
                type="text"
                placeholder="Account Number (e.g. MCFG-0001)"
                value={accountNo}
                onChange={(e) => setAccountNo(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={loadingPortal}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold transition"
              >
                {loadingPortal ? "Searching..." : "Search"}
              </button>
            </form>
            {portalError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
                {portalError}
              </div>
            )}
            {portalData && (
              <div className="space-y-4 border-t border-slate-800 pt-6">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-xl font-bold text-white">{portalData.fullName}</h3>
                    <p className="text-slate-400 text-sm">
                      {portalData.accountNumber} • {portalData.plan?.name} (₱{portalData.plan?.price}/mo)
                    </p>
                    <p className="text-xs text-slate-500 mt-1">Branch: {portalData.branch?.name}</p>
                  </div>
                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      portalData.status === "ACTIVE"
                        ? "bg-emerald-500/20 text-emerald-400"
                        : "bg-rose-500/20 text-rose-400"
                    }`}
                  >
                    {portalData.status}
                  </span>
                </div>
              </div>
            )}
          </div>
        </main>
      )}

      {/* ADMIN WORKSPACE */}
      {view === "admin" && (
        <main className="max-w-7xl mx-auto px-4 py-8 space-y-6">
          {/* Header & Sub-navigation */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex flex-wrap gap-2">
              {[
                { id: "overview", label: "Dashboard", icon: LayoutDashboard },
                { id: "subscribers", label: `Subscribers (${subscribers.length})`, icon: Users },
                { id: "routers", label: `MikroTik Routers (${routers.length})`, icon: RouterIcon },
                { id: "setup", label: "Branches & Plans", icon: Building2 },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setAdminTab(t.id as any)}
                  className={`px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition ${
                    adminTab === t.id
                      ? "bg-emerald-500 text-slate-950 font-semibold"
                      : "bg-slate-900 text-slate-300 hover:bg-slate-800 border border-slate-800"
                  }`}
                >
                  <t.icon className="w-4 h-4" />
                  {t.label}
                </button>
              ))}
            </div>
            <button
              onClick={loadAllAdminData}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium flex items-center gap-1.5 self-start"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sync Data
            </button>
          </div>

          {/* TAB 1: OVERVIEW */}
          {adminTab === "overview" && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-slate-400 text-xs uppercase font-semibold">Total Subscribers</p>
                  <p className="text-3xl font-bold text-white mt-2">{stats.totalSubscribers}</p>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-slate-400 text-xs uppercase font-semibold">Active / Online</p>
                  <p className="text-3xl font-bold text-emerald-400 mt-2">{stats.activeSubscribers}</p>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-slate-400 text-xs uppercase font-semibold">Disconnected</p>
                  <p className="text-3xl font-bold text-rose-400 mt-2">{stats.disconnectedSubscribers}</p>
                </div>
                <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                  <p className="text-slate-400 text-xs uppercase font-semibold">Paid Invoices</p>
                  <p className="text-3xl font-bold text-blue-400 mt-2">{stats.paidInvoices}</p>
                </div>
              </div>

              {branches.length === 0 && (
                <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-sm">
                  <strong>Quick Start Guide:</strong> Pumunta muna sa <strong>Branches & Plans</strong> tab para gumawa ng unang Branch at Plan, pagkatapos ay i-add ang iyong <strong>MikroTik Router</strong> bago mag-register ng Subscribers.
                </div>
              )}
            </div>
          )}

          {/* TAB 2: SUBSCRIBERS + AUTO MIKROTIK SYNC */}
          {adminTab === "subscribers" && (
            <div className="grid lg:grid-cols-3 gap-6">
              {/* Add Subscriber Form */}
              <form
                onSubmit={handleCreateSubscriber}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
              >
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-400" /> Add New Subscriber
                </h3>
                <input
                  required
                  placeholder="Account No. (e.g. MCFG-0001)"
                  value={subForm.accountNumber}
                  onChange={(e) => setSubForm({ ...subForm, accountNumber: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
                <input
                  required
                  placeholder="Full Name"
                  value={subForm.fullName}
                  onChange={(e) => setSubForm({ ...subForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
                <input
                  placeholder="Palayaw / Nickname (Optional)"
                  value={subForm.nickname}
                  onChange={(e) => setSubForm({ ...subForm, nickname: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="Phone Number"
                    value={subForm.phone}
                    onChange={(e) => setSubForm({ ...subForm, phone: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                  <input
                    required
                    type="number"
                    min="1"
                    max="31"
                    placeholder="Due Day (1-31)"
                    value={subForm.billingDay}
                    onChange={(e) => setSubForm({ ...subForm, billingDay: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <input
                  required
                  placeholder="Address / Purok / Barangay"
                  value={subForm.address}
                  onChange={(e) => setSubForm({ ...subForm, address: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    required
                    placeholder="PPPoE Username"
                    value={subForm.pppoeUsername}
                    onChange={(e) => setSubForm({ ...subForm, pppoeUsername: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                  <input
                    required
                    placeholder="PPPoE Password"
                    value={subForm.pppoePassword}
                    onChange={(e) => setSubForm({ ...subForm, pppoePassword: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <select
                  required
                  value={subForm.branchId}
                  onChange={(e) => setSubForm({ ...subForm, branchId: e.target.value })}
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
                  value={subForm.planId}
                  onChange={(e) => setSubForm({ ...subForm, planId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="">Select Plan</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - ₱{p.price}
                    </option>
                  ))}
                </select>
                <select
                  required
                  value={subForm.routerId}
                  onChange={(e) => setSubForm({ ...subForm, routerId: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="">Select MikroTik Router</option>
                  {routers.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name} ({r.ipAddress})
                    </option>
                  ))}
                </select>
                <button
                  disabled={submitting}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-sm transition"
                >
                  {submitting ? "Syncing to MikroTik..." : "Save & Create PPPoE Secret"}
                </button>
              </form>

              {/* Subscribers Table */}
              <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <div className="flex items-center gap-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2">
                  <Search className="w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Search by Name, Palayaw, Account No, or PPPoE user..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="bg-transparent text-sm w-full focus:outline-none"
                  />
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-xs text-slate-400 uppercase border-b border-slate-800">
                      <tr>
                        <th className="py-3 px-2">Account / Client</th>
                        <th className="py-3 px-2">PPPoE / Plan</th>
                        <th className="py-3 px-2">Status</th>
                        <th className="py-3 px-2 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {filteredSubs.map((s) => (
                        <tr key={s.id} className="hover:bg-slate-800/40">
                          <td className="py-3 px-2">
                            <p className="font-semibold text-white">
                              {s.fullName}{" "}
                              {s.nickname && <span className="text-xs text-emerald-400">({s.nickname})</span>}
                            </p>
                            <p className="text-xs text-slate-400">
                              {s.accountNumber} • Due: {s.billingDay}th
                            </p>
                          </td>
                          <td className="py-3 px-2">
                            <p className="text-slate-200 font-mono text-xs">{s.pppoeUsername}</p>
                            <p className="text-xs text-slate-400">{s.plan?.name}</p>
                          </td>
                          <td className="py-3 px-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                                s.status === "ACTIVE"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {s.status}
                            </span>
                          </td>
                          <td className="py-3 px-2 text-right">
                            <button
                              onClick={() => handleToggleSubStatus(s.id, s.status)}
                              className={`px-3 py-1 rounded-lg text-xs font-medium inline-flex items-center gap-1 ${
                                s.status === "ACTIVE"
                                  ? "bg-rose-500/20 text-rose-400 hover:bg-rose-500/30"
                                  : "bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30"
                              }`}
                            >
                              <Power className="w-3 h-3" />
                              {s.status === "ACTIVE" ? "Cut Off" : "Reconnect"}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: MIKROTIK ROUTERS */}
          {adminTab === "routers" && (
            <div className="grid md:grid-cols-3 gap-6">
              <form
                onSubmit={handleCreateRouter}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 h-fit"
              >
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Plus className="w-4 h-4 text-emerald-400" /> Bind MikroTik Router
                </h3>
                <input
                  required
                  placeholder="Router Name (e.g. Main Tower CCR)"
                  value={routerForm.name}
                  onChange={(e) => setRouterForm({ ...routerForm, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    required
                    placeholder="IP (e.g. 192.168.88.1)"
                    value={routerForm.ipAddress}
                    onChange={(e) => setRouterForm({ ...routerForm, ipAddress: e.target.value })}
                    className="col-span-2 px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                  <input
                    required
                    placeholder="API Port"
                    value={routerForm.apiPort}
                    onChange={(e) => setRouterForm({ ...routerForm, apiPort: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                </div>
                <input
                  required
                  placeholder="RouterOS API Username"
                  value={routerForm.username}
                  onChange={(e) => setRouterForm({ ...routerForm, username: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
                <input
                  required
                  type="password"
                  placeholder="RouterOS API Password"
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
                  <option value="">Assign to Branch</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <button
                  disabled={submitting}
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-semibold text-sm"
                >
                  Save Router
                </button>
              </form>

              <div className="md:col-span-2 space-y-4">
                {routers.map((r) => {
                  const test = routerTestResult[r.id];
                  return (
                    <div key={r.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-bold text-white flex items-center gap-2">
                            {r.name}
                            <span className="text-xs font-normal px-2 py-0.5 rounded bg-slate-800 text-slate-300">
                              {r.branch?.name}
                            </span>
                          </h4>
                          <p className="text-xs text-slate-400 font-mono">
                            {r.ipAddress}:{r.apiPort} (User: {r.username})
                          </p>
                        </div>
                        <button
                          onClick={() => handleTestRouter(r.id)}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Terminal className="w-3.5 h-3.5" />
                          {test?.loading ? "Connecting..." : "Test RouterOS API"}
                        </button>
                      </div>

                      {test && !test.loading && (
                        <div
                          className={`p-3 rounded-xl text-xs font-mono ${
                            test.online
                              ? "bg-emerald-500/10 border border-emerald-500/30 text-emerald-300"
                              : "bg-rose-500/10 border border-rose-500/30 text-rose-300"
                          }`}
                        >
                          {test.online
                            ? `ONLINE • Active PPPoE: ${test.activeSessionsCount} • CPU Load: ${test.cpuLoad}% • Uptime: ${test.uptime}`
                            : `OFFLINE • Error: ${test.error}`}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 4: BRANCHES & PLANS */}
          {adminTab === "setup" && (
            <div className="grid md:grid-cols-2 gap-6">
              {/* Branches */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-400" /> Branches
                </h3>
                <form onSubmit={handleCreateBranch} className="space-y-2.5">
                  <input
                    required
                    placeholder="Branch Name (e.g. Santa Ana Main)"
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
                    placeholder="Branch GCash Number (for Client Portal)"
                    value={branchForm.gcashNumber}
                    onChange={(e) => setBranchForm({ ...branchForm, gcashNumber: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
                  >
                    + Add Branch
                  </button>
                </form>
                <div className="space-y-2 pt-2">
                  {branches.map((b) => (
                    <div key={b.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                      <div>
                        <p className="font-medium text-white text-sm">{b.name}</p>
                        <p className="text-xs text-slate-400">GCash: {b.gcashNumber || "N/A"}</p>
                      </div>
                      <span className="text-xs text-slate-500">{b._count?.subscribers || 0} subs</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Internet Plans */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                <h3 className="font-semibold text-white flex items-center gap-2">
                  <Layers className="w-4 h-4 text-emerald-400" /> Internet Plans (Linked to MikroTik Profile)
                </h3>
                <form onSubmit={handleCreatePlan} className="space-y-2.5">
                  <input
                    required
                    placeholder="Plan Name (e.g. Fiber Unli 50Mbps)"
                    value={planForm.name}
                    onChange={(e) => setPlanForm({ ...planForm, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      required
                      type="number"
                      placeholder="Monthly Price (₱)"
                      value={planForm.price}
                      onChange={(e) => setPlanForm({ ...planForm, price: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                    />
                    <input
                      required
                      placeholder="MikroTik PPP Profile Name"
                      value={planForm.mikrotikProfile}
                      onChange={(e) => setPlanForm({ ...planForm, mikrotikProfile: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                    />
                  </div>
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
                  <button
                    type="submit"
                    className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-sm"
                  >
                    + Add Plan
                  </button>
                </form>
                <div className="space-y-2 pt-2">
                  {plans.map((p) => (
                    <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between">
                      <div>
                        <p className="font-medium text-white text-sm">
                          {p.name} — <span className="text-emerald-400">₱{p.price}</span>
                        </p>
                        <p className="text-xs text-slate-400 font-mono">Profile: {p.mikrotikProfile}</p>
                      </div>
                      <span className="text-xs text-slate-500">{p.branch?.name}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </main>
      )}
    </div>
  );
}