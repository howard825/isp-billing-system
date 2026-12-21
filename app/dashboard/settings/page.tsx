"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Building2, Wifi, Users, Pencil, Trash2, MessageSquare, ShieldCheck, Sliders, Image as ImageIcon, Copy, Check } from "lucide-react";

const PERMISSION_KEYS = [
  { key: "MANAGE_SUBSCRIBERS", label: "Edit/Add Subs" },
  { key: "CUTOFF_RECONNECT", label: "Cut/Reconnect" },
  { key: "APPROVE_PAYMENTS", label: "Approve Payments" },
  { key: "GENERATE_BILLS", label: "Generate Bills" },
  { key: "MANAGE_ROUTERS", label: "MikroTik Ops" },
];

export default function SettingsPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [plans, setPlans] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [tenants, setTenants] = useState<any[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [editingBranchId, setEditingBranchId] = useState<string | null>(null);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [copiedBranchId, setCopiedBranchId] = useState<string | null>(null);

  const [storefrontForm, setStorefrontForm] = useState({
    companyName: "",
    logoUrl: "",
    heroTitle: "",
    heroSubtitle: "",
    androidAppUrl: "",
    semaphoreApiKey: "",
    semaphoreSenderName: "",
  });
  const [savingBrand, setSavingBrand] = useState(false);

  const emptyBranch = {
    name: "",
    address: "",
    gcashNumber: "",
    gcashQrUrl: "",
    dueReminderDays: "3",
    gracePeriodDays: "3",
    overdueProfile: "OVERDUE",
    telegramBotToken: "",
    telegramChatId: "",
    smsGatewayUrl: "",
    smsReminderTpl: "",
    smsReceiptTpl: "",
    paymongoSecretKey: "",
    genieacsUrl: "",
  };

  const [branchForm, setBranchForm] = useState(emptyBranch);
  const [planForm, setPlanForm] = useState({
    name: "",
    price: "",
    mikrotikProfile: "",
    rateLimit: "",
    branchId: "",
  });
  const [userForm, setUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "STAFF",
    branchId: "",
    permissions: [] as string[],
  });

  const [blastForm, setBlastForm] = useState({ branchId: "", audience: "ALL", message: "" });
  const [blasting, setBlasting] = useState(false);

  const loadAll = async () => {
    const saved = localStorage.getItem("rms_user");
    const parsedUser = saved ? JSON.parse(saved) : null;
    if (parsedUser) {
      setCurrentUser(parsedUser);
      setStorefrontForm((prev) => ({
        ...prev,
        companyName: prev.companyName || parsedUser.tenant?.companyName || "",
        logoUrl: prev.logoUrl || parsedUser.tenant?.logoUrl || "",
        semaphoreSenderName: prev.semaphoreSenderName || parsedUser.tenant?.semaphoreSenderName || "",
      }));
    }

    const [br, pl, us] = await Promise.all([
      apiFetch("/api/branches"),
      apiFetch("/api/plans"),
      apiFetch("/api/users"),
    ]);
    if (Array.isArray(br)) setBranches(br);
    if (Array.isArray(pl)) setPlans(pl);
    if (Array.isArray(us)) setUsers(us);

    if (parsedUser?.role === "SUPER_ADMIN") {
      const tn = await apiFetch("/api/admin/tenants");
      if (Array.isArray(tn)) setTenants(tn);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      return alert("Masyadong malaki ang logo (max 5MB).");
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setStorefrontForm((prev) => ({ ...prev, logoUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleGcashQrUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      e.target.value = "";
      return alert("Masyadong malaki ang GCash QR image (max 4MB).");
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setBranchForm((prev) => ({ ...prev, gcashQrUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const copyReminderLink = (branchId: string) => {
    const url = `https://swifftnet.site/reminder/${branchId}`;
    navigator.clipboard.writeText(url);
    setCopiedBranchId(branchId);
    setTimeout(() => setCopiedBranchId(null), 1500);
  };

  const handleSaveStorefront = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBrand(true);
    const res = await apiFetch("/api/tenant/storefront", {
      method: "PUT",
      body: JSON.stringify(storefrontForm),
    });
    setSavingBrand(false);
    if (res?.error) {
      alert(res.error);
    } else {
      alert("Brand logo, storefront & Semaphore SMS settings saved!");
      if (currentUser?.tenant) {
        const updatedUser = {
          ...currentUser,
          tenant: {
            ...currentUser.tenant,
            companyName: storefrontForm.companyName,
            logoUrl: storefrontForm.logoUrl,
            semaphoreSenderName: storefrontForm.semaphoreSenderName,
          },
        };
        setCurrentUser(updatedUser);
        localStorage.setItem("rms_user", JSON.stringify(updatedUser));
      }
      setStorefrontForm((prev) => ({ ...prev, semaphoreApiKey: "" }));
      loadAll();
    }
  };

  const startEditBranch = (b: any) => {
    setEditingBranchId(b.id);
    setBranchForm({
      name: b.name || "",
      address: b.address || "",
      gcashNumber: b.gcashNumber || "",
      gcashQrUrl: b.gcashQrUrl || "",
      dueReminderDays: String(b.dueReminderDays ?? 3),
      gracePeriodDays: String(b.gracePeriodDays ?? 3),
      overdueProfile: b.overdueProfile || "OVERDUE",
      telegramBotToken: b.telegramBotToken || "",
      telegramChatId: b.telegramChatId || "",
      smsGatewayUrl: b.smsGatewayUrl || "",
      smsReminderTpl: b.smsReminderTpl || "",
      smsReceiptTpl: b.smsReceiptTpl || "",
      paymongoSecretKey: b.paymongoSecretKey || "",
      genieacsUrl: b.genieacsUrl || "",
    });
  };

  const startEditPlan = (p: any) => {
    setEditingPlanId(p.id);
    setPlanForm({
      name: p.name || "",
      price: String(p.price ?? 0),
      mikrotikProfile: p.mikrotikProfile || "",
      rateLimit: "",
      branchId: p.branchId || p.branch?.id || "",
    });
  };

  const handleDeletePlan = async (plan: any) => {
    if (!confirm(`Sigurado ka bang gusto mong i-delete ang plan "${plan.name}"?`)) return;
    const res = await apiFetch(`/api/plans/${plan.id}`, {
      method: "DELETE",
    });
    if (res?.error) {
      alert(res.error);
      return;
    }
    alert(res?.message || "Plan deleted!");
    if (editingPlanId === plan.id) {
      setEditingPlanId(null);
      setPlanForm({ name: "", price: "", mikrotikProfile: "", rateLimit: "", branchId: "" });
    }
    loadAll();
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

  const toggleNewUserPerm = (key: string) => {
    setUserForm((prev) => ({
      ...prev,
      permissions: prev.permissions.includes(key)
        ? prev.permissions.filter((k) => k !== key)
        : [...prev.permissions, key],
    }));
  };

  const handleSmsBlast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!blastForm.branchId) return alert("Pumili muna ng branch.");
    setBlasting(true);
    const res = await apiFetch(`/api/branches/${blastForm.branchId}/sms-blast`, {
      method: "POST",
      body: JSON.stringify({ audience: blastForm.audience, message: blastForm.message }),
    });
    setBlasting(false);
    alert(res.message || res.error);
    if (!res.error) setBlastForm({ ...blastForm, message: "" });
  };

  return (
    <div className="space-y-6">
      {/* ISP BRANDING, LOGO, STOREFRONT & SEMAPHORE SMS SETTINGS */}
      <form
        onSubmit={handleSaveStorefront}
        className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-emerald-400" /> ISP Brand Logo, Storefront & Semaphore SMS Settings
            </h3>
            <p className="text-[11px] text-slate-400">
              Ang logo na ia-upload mo rito ay automatic na lilitaw sa iyong <strong>Sales Invoice / Official Receipt (SI)</strong>, Client Portal, at public storefront. Ang Semaphore account mo rito ay gagamitin sa <strong>lahat ng branches</strong> mo.
            </p>
          </div>
          {storefrontForm.logoUrl && (
            <div className="p-2 bg-slate-950 border border-slate-800 rounded-xl flex items-center gap-3">
              <img
                src={storefrontForm.logoUrl}
                alt="ISP Logo Preview"
                className="h-10 w-auto object-contain"
              />
              <button
                type="button"
                onClick={() => setStorefrontForm((prev) => ({ ...prev, logoUrl: "" }))}
                className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold"
              >
                Remove
              </button>
            </div>
          )}
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          <div>
            <label className="text-[10px] text-slate-400 uppercase block mb-1">Company / ISP Name</label>
            <input
              required
              placeholder="e.g. SwifftNet Fiber"
              value={storefrontForm.companyName}
              onChange={(e) => setStorefrontForm({ ...storefrontForm, companyName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase block mb-1">Upload Logo (PNG/JPG, max 5MB)</label>
            <input
              type="file"
              accept="image/*"
              onChange={handleLogoUpload}
              className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase block mb-1">Or Direct Logo Image URL</label>
            <input
              placeholder="https://example.com/logo.png"
              value={storefrontForm.logoUrl}
              onChange={(e) => setStorefrontForm({ ...storefrontForm, logoUrl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
            />
          </div>
          <input
            placeholder="Storefront Hero Title (Optional)"
            value={storefrontForm.heroTitle}
            onChange={(e) => setStorefrontForm({ ...storefrontForm, heroTitle: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
          />
          <input
            placeholder="Storefront Hero Subtitle (Optional)"
            value={storefrontForm.heroSubtitle}
            onChange={(e) => setStorefrontForm({ ...storefrontForm, heroSubtitle: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
          />
          <input
            placeholder="Android App Download URL (Optional)"
            value={storefrontForm.androidAppUrl}
            onChange={(e) => setStorefrontForm({ ...storefrontForm, androidAppUrl: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
          />
        </div>

        {/* SEMAPHORE SMS (TENANT-WIDE FOR ALL BRANCHES) */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-3 border-t border-slate-800 items-end">
          <div>
            <label className="text-[10px] text-emerald-400 uppercase font-semibold block mb-1">
              Semaphore API Key (All Branches)
            </label>
            <input
              type="password"
              placeholder="Leave blank to keep existing key"
              value={storefrontForm.semaphoreApiKey}
              onChange={(e) => setStorefrontForm({ ...storefrontForm, semaphoreApiKey: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
            />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 uppercase block mb-1">
              Semaphore Sender Name (Optional, max 11 chars)
            </label>
            <input
              maxLength={11}
              placeholder="e.g. SwifftNet"
              value={storefrontForm.semaphoreSenderName}
              onChange={(e) => setStorefrontForm({ ...storefrontForm, semaphoreSenderName: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={savingBrand}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs whitespace-nowrap"
          >
            {savingBrand ? "Saving..." : "Save Branding & Semaphore"}
          </button>
        </div>
      </form>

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

            {/* GCASH QR CODE UPLOAD */}
            <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-emerald-400 uppercase font-semibold">
                  GCash QR Code (Overdue Reminder Page)
                </label>
                {branchForm.gcashQrUrl && (
                  <button
                    type="button"
                    onClick={() => setBranchForm((prev) => ({ ...prev, gcashQrUrl: "" }))}
                    className="text-[10px] text-rose-400 hover:text-rose-300 font-semibold"
                  >
                    Remove
                  </button>
                )}
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleGcashQrUpload}
                className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
              />
              <input
                placeholder="Or Direct GCash QR Image URL"
                value={branchForm.gcashQrUrl}
                onChange={(e) => setBranchForm({ ...branchForm, gcashQrUrl: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono"
              />
              {branchForm.gcashQrUrl && (
                <div className="flex justify-center pt-1">
                  <div className="bg-white p-2 rounded-lg">
                    <img
                      src={branchForm.gcashQrUrl}
                      alt="GCash QR Preview"
                      className="w-28 h-28 object-contain"
                    />
                  </div>
                </div>
              )}
            </div>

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
            <input placeholder="SMS Gateway Webhook URL (Optional Fallback)" value={branchForm.smsGatewayUrl} onChange={(e) => setBranchForm({ ...branchForm, smsGatewayUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
            <textarea
              rows={2}
              placeholder="Custom Due SMS Template (Vars: {name}, {amount}, {inv}, {due})"
              value={branchForm.smsReminderTpl}
              onChange={(e) => setBranchForm({ ...branchForm, smsReminderTpl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
            <textarea
              rows={2}
              placeholder="Custom Payment Receipt SMS Template (Vars: {name}, {amount}, {inv})"
              value={branchForm.smsReceiptTpl}
              onChange={(e) => setBranchForm({ ...branchForm, smsReceiptTpl: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
            <input type="password" placeholder="PayMongo Secret Key (sk_live_...)" value={branchForm.paymongoSecretKey} onChange={(e) => setBranchForm({ ...branchForm, paymongoSecretKey: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
            <input placeholder="GenieACS NBI URL (e.g. http://192.168.1.50:7557)" value={branchForm.genieacsUrl} onChange={(e) => setBranchForm({ ...branchForm, genieacsUrl: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />

            <button type="submit" className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
              {editingBranchId ? "Update Branch Settings" : "+ Add Branch"}
            </button>
          </form>

          <div className="space-y-2 pt-2">
            {branches.map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-white">{b.name}</p>
                    <p className="text-slate-400">
                      GCash: {b.gcashNumber || "N/A"} • QR: {b.gcashQrUrl ? "✓" : "None"} • Grace: {b.gracePeriodDays ?? 3}d
                    </p>
                    <p className="text-emerald-400 mt-0.5">
                      Subs: {b._count?.subscribers} • Wall: {b.overdueProfile || "OVERDUE"}
                    </p>
                  </div>
                  <button onClick={() => startEditBranch(b)} title="Edit Branch" className="p-1.5 rounded-lg bg-slate-900 hover:text-amber-300 text-slate-400">
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => copyReminderLink(b.id)}
                  className="w-full py-1.5 px-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[10px] font-mono text-emerald-300 flex items-center justify-between gap-2"
                >
                  <span className="truncate">/reminder/{b.id}</span>
                  <span className="flex items-center gap-1 shrink-0 font-sans font-semibold text-slate-300">
                    {copiedBranchId === b.id ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    {copiedBranchId === b.id ? "Copied" : "Copy Link"}
                  </span>
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* PLANS & SMS BLAST */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Wifi className="w-4 h-4 text-blue-400" />{" "}
                {editingPlanId ? "Edit Internet Plan & Price" : "Internet Plans (2-Way MikroTik Profile Sync)"}
              </h3>
              {editingPlanId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPlanId(null);
                    setPlanForm({ name: "", price: "", mikrotikProfile: "", rateLimit: "", branchId: "" });
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
              )}
            </div>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = editingPlanId
                  ? await apiFetch(`/api/plans/${editingPlanId}`, {
                      method: "PUT",
                      body: JSON.stringify(planForm),
                    })
                  : await apiFetch("/api/plans/push-to-mikrotik", {
                      method: "POST",
                      body: JSON.stringify(planForm),
                    });
                if (res?.message) alert(res.message);
                if (res?.error) alert(res.error);
                setEditingPlanId(null);
                setPlanForm({ name: "", price: "", mikrotikProfile: "", rateLimit: "", branchId: "" });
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
              {!editingPlanId && (
                <input placeholder="Rate Limit (e.g. 50M/50M - auto-creates profile)" value={planForm.rateLimit} onChange={(e) => setPlanForm({ ...planForm, rateLimit: e.target.value })} className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono" />
              )}
              <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 text-white font-bold text-sm">
                {editingPlanId ? "Update Plan & Price" : "+ Add Plan & Push to MikroTik"}
              </button>
            </form>
            <div className="space-y-2 pt-2">
              {plans.map((p) => (
                <div key={p.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center gap-2 text-xs">
                  <div>
                    <p className="font-bold text-white">{p.name} (₱{p.price})</p>
                    <p className="text-slate-400 font-mono">Profile: {p.mikrotikProfile}</p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="text-slate-500 mr-1">{p.branch?.name}</span>
                    <button
                      type="button"
                      onClick={() => startEditPlan(p)}
                      title="Edit Plan & Price"
                      className="p-1.5 rounded-lg bg-slate-900 hover:text-amber-300 text-slate-400"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeletePlan(p)}
                      title="Delete Plan"
                      className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* BRANCH SMS BLAST */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="font-bold text-white text-sm flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" /> Branch SMS Blast
            </h3>
            <p className="text-[11px] text-slate-400">
              Magpadala ng mass SMS announcement sa mga subscribers ng branch (gamitin ang <code className="text-emerald-400">{"{name}"}</code> o <code className="text-emerald-400">{"{acct}"}</code>).
            </p>
            <form onSubmit={handleSmsBlast} className="space-y-2.5">
              <select
                required
                value={blastForm.branchId}
                onChange={(e) => setBlastForm({ ...blastForm, branchId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="">Select Branch</option>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <select
                value={blastForm.audience}
                onChange={(e) => setBlastForm({ ...blastForm, audience: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="ALL">All Branch Subscribers</option>
                <option value="ACTIVE">Active Subscribers Only</option>
                <option value="DISCONNECTED">Disconnected / Overdue Only</option>
              </select>
              <textarea
                required
                rows={3}
                placeholder="Hi {name}, scheduled fiber maintenance tonight 1AM-3AM..."
                value={blastForm.message}
                onChange={(e) => setBlastForm({ ...blastForm, message: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
              <button
                disabled={blasting}
                type="submit"
                className="w-full py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
              >
                {blasting ? "Sending Blast..." : "Send SMS Blast"}
              </button>
            </form>
          </div>
        </div>

        {/* STAFF & GRANULAR PERMISSIONS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-purple-400" /> Staff Accounts & Permissions
          </h3>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await apiFetch("/api/users", { method: "POST", body: JSON.stringify(userForm) });
              setUserForm({ name: "", email: "", password: "", role: "STAFF", branchId: "", permissions: [] });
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

            <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 space-y-1.5">
              <p className="text-[10px] text-slate-400 uppercase font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3 text-purple-400" /> Granular Permissions
              </p>
              <div className="flex flex-wrap gap-1.5">
                {PERMISSION_KEYS.map((pk) => {
                  const active = userForm.permissions.includes(pk.key);
                  return (
                    <button
                      type="button"
                      key={pk.key}
                      onClick={() => toggleNewUserPerm(pk.key)}
                      className={`px-2 py-1 rounded text-[10px] font-semibold border ${
                        active
                          ? "bg-purple-600/30 border-purple-500 text-purple-200"
                          : "bg-slate-900 border-slate-800 text-slate-400"
                      }`}
                    >
                      {active ? "✓ " : "+ "}
                      {pk.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <button type="submit" className="w-full py-2 rounded-xl bg-purple-600 text-white font-bold text-sm">+ Add Staff</button>
          </form>

          <div className="space-y-2 pt-2">
            {users.map((u) => {
              const perms: string[] = Array.isArray(u.permissions) ? u.permissions : [];
              return (
                <div key={u.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-bold text-white">{u.name}</p>
                      <p className="text-slate-400">{u.email}</p>
                    </div>
                    <span className="px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 font-semibold">{u.role}</span>
                  </div>
                  <div className="flex flex-wrap gap-1 pt-1">
                    {PERMISSION_KEYS.map((pk) => {
                      const hasPerm = perms.includes(pk.key);
                      return (
                        <button
                          key={pk.key}
                          onClick={async () => {
                            const nextPerms = hasPerm
                              ? perms.filter((x) => x !== pk.key)
                              : [...perms, pk.key];
                            await apiFetch(`/api/users/${u.id}/permissions`, {
                              method: "PUT",
                              body: JSON.stringify({ branchId: u.branch?.id || null, permissions: nextPerms }),
                            });
                            loadAll();
                          }}
                          className={`px-1.5 py-0.5 rounded text-[10px] ${
                            hasPerm ? "bg-emerald-500/20 text-emerald-300" : "bg-slate-900 text-slate-500"
                          }`}
                        >
                          {pk.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* SUPER ADMIN MODULAR TENANT ADD-ONS */}
      {currentUser?.role === "SUPER_ADMIN" && tenants.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h3 className="font-bold text-white text-sm flex items-center gap-2">
            <Sliders className="w-4 h-4 text-amber-400" /> Super Admin: ISP Tenant Add-Ons (+Extra Routers & Custom Domain)
          </h3>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
            {tenants.map((t) => (
              <form
                key={t.id}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const fd = new FormData(e.currentTarget);
                  const res = await apiFetch(`/api/admin/tenants/${t.id}/addons`, {
                    method: "PUT",
                    body: JSON.stringify({
                      extraRouters: Number(fd.get("extraRouters") || 0),
                      customDomain: fd.get("customDomain") || null,
                    }),
                  });
                  alert(res.message || res.error);
                  loadAll();
                }}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs"
              >
                <div className="flex justify-between items-center">
                  <p className="font-bold text-white">{t.companyName}</p>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                    {t.planTier}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[10px] text-slate-400 block">+Extra Routers</label>
                    <input
                      name="extraRouters"
                      type="number"
                      min="0"
                      defaultValue={t.extraRouters || 0}
                      className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] text-slate-400 block">Custom Domain</label>
                    <input
                      name="customDomain"
                      placeholder="billing.clientisp.ph"
                      defaultValue={t.customDomain || ""}
                      className="w-full px-2.5 py-1.5 rounded bg-slate-900 border border-slate-700 text-xs font-mono"
                    />
                  </div>
                </div>
                <button type="submit" className="w-full py-1.5 rounded-lg bg-amber-400 text-slate-950 font-bold text-xs">
                  Save Add-Ons
                </button>
              </form>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}