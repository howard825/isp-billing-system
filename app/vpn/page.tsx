"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import SupportChatWidget from "@/components/SupportChatWidget";
import { Shield, Copy, Check, Plus, LogOut, Terminal, Wifi, ArrowLeft, RefreshCw, Power, Trash2, Network, X, RotateCcw, Sparkles } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

export default function RemoteVpnPage() {
  const [token, setToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authForm, setAuthForm] = useState({ name: "", email: "", password: "", otp: "" });
  const [otpSent, setOtpSent] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [orders, setOrders] = useState<any[]>([]);
  const [orderForm, setOrderForm] = useState({ label: "", planCycle: "YEARLY", referenceNo: "", proofImageUrl: "" });
  const [fileInputKey, setFileInputKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [kickingId, setKickingId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // 1-Day Trial State
  const [trialLabel, setTrialLabel] = useState("");
  const [startingTrial, setStartingTrial] = useState(false);

  // Extra Port Form State
  const [extraPortOrderId, setExtraPortOrderId] = useState<string | null>(null);
  const [extraForm, setExtraForm] = useState({ label: "", targetPort: "", referenceNo: "", proofImageUrl: "" });
  const [extraSubmitting, setExtraSubmitting] = useState(false);

  // Renew / Upgrade Modal State
  const [renewOrder, setRenewOrder] = useState<any | null>(null);
  const [renewForm, setRenewForm] = useState({ planCycle: "YEARLY", referenceNo: "", proofImageUrl: "" });
  const [renewFileKey, setRenewFileKey] = useState(0);
  const [renewSubmitting, setRenewSubmitting] = useState(false);

  const hasUsedTrial = Boolean(customer?.trialUsed) || orders.some((o) => o.isTrial || o.planCycle === "TRIAL");

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const fetchOrders = async (tkn: string, isManual = false) => {
    if (isManual) setRefreshing(true);
    try {
      const res = await fetch(`${API_URL}/api/vpn/orders`, {
        headers: { Authorization: `Bearer ${tkn}` },
      });
      if (res.ok) {
        setOrders(await res.json());
      }
    } finally {
      if (isManual) setRefreshing(false);
    }
  };

  useEffect(() => {
    const savedToken = localStorage.getItem("rms_vpn_token");
    const savedCust = localStorage.getItem("rms_vpn_customer");
    if (savedToken && savedCust) {
      setToken(savedToken);
      setCustomer(JSON.parse(savedCust));
      fetchOrders(savedToken);
    }
  }, []);

  // Auto-check every 15 seconds kung connected na sa server
  useEffect(() => {
    if (!token) return;
    const interval = setInterval(() => {
      fetchOrders(token);
    }, 15000);
    return () => clearInterval(interval);
  }, [token]);

  const handleStartTrial = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setStartingTrial(true);
    try {
      const res = await fetch(`${API_URL}/api/vpn/orders/trial`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ label: trialLabel.trim() || "Trial Router" }),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Hindi ma-activate ang free trial.");

      alert(data.message || "1-Day Free Trial activated!");
      setTrialLabel("");
      const updatedCust = { ...customer, trialUsed: true };
      setCustomer(updatedCust);
      localStorage.setItem("rms_vpn_customer", JSON.stringify(updatedCust));
      fetchOrders(token);
    } finally {
      setStartingTrial(false);
    }
  };

  const handleKick = async (orderId: string, label: string) => {
    if (!token) return;
    if (!confirm(`I-kick (reconnect) ang "${label}" sa VPN server?`)) return;
    setKickingId(orderId);
    try {
      const res = await fetch(`${API_URL}/api/vpn/orders/${orderId}/kick`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to kick session.");
      alert(data.message);
      fetchOrders(token);
    } finally {
      setKickingId(null);
    }
  };

  const handleSendOtp = async () => {
    if (!authForm.email.trim()) return alert("Ilagay muna ang email address mo.");
    setSendingOtp(true);
    try {
      const res = await fetch(`${API_URL}/api/vpn/auth/send-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: authForm.email }),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Hindi naipadala ang OTP.");
      setOtpSent(true);
      alert(data.message || "Naipadala na ang 6-digit OTP sa email mo!");
    } finally {
      setSendingOtp(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authMode === "register" && authForm.otp.trim().length !== 6) {
      return alert("Ilagay ang 6-digit OTP na pinadala sa email mo.");
    }
    setLoading(true);
    const endpoint = authMode === "login" ? "/api/vpn/auth/login" : "/api/vpn/auth/register";
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(authForm),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return alert(data.error || "Authentication failed");

    localStorage.setItem("rms_vpn_token", data.token);
    localStorage.setItem("rms_vpn_customer", JSON.stringify(data.customer));
    setToken(data.token);
    setCustomer(data.customer);
    setAuthForm({ name: "", email: "", password: "", otp: "" });
    setOtpSent(false);
    fetchOrders(data.token);
  };

  const handleProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setOrderForm((prev) => ({ ...prev, proofImageUrl: "" }));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      e.target.value = "";
      return alert("Max 4MB image.");
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setOrderForm((prev) => ({ ...prev, proofImageUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleExtraProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setExtraForm((prev) => ({ ...prev, proofImageUrl: "" }));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      e.target.value = "";
      return alert("Max 4MB image.");
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setExtraForm((prev) => ({ ...prev, proofImageUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const handleRenewProofUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setRenewForm((prev) => ({ ...prev, proofImageUrl: "" }));
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      e.target.value = "";
      return alert("Max 4MB image.");
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setRenewForm((prev) => ({ ...prev, proofImageUrl: String(reader.result || "") }));
    };
    reader.readAsDataURL(file);
  };

  const openRenewModal = (order: any) => {
    setRenewOrder(order);
    setRenewForm({
      planCycle: "YEARLY",
      referenceNo: "",
      proofImageUrl: "",
    });
    setRenewFileKey((k) => k + 1);
  };

  const handleRenewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !renewOrder) return;
    if (!renewForm.referenceNo.trim() || !renewForm.proofImageUrl) {
      return alert("Ilagay ang GCash Reference No. at i-upload ang proof of payment screenshot.");
    }
    setRenewSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/vpn/orders/${renewOrder.id}/renew`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(renewForm),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Renewal failed.");
      alert(data.message || "Renewal submitted successfully!");
      setRenewOrder(null);
      setRenewForm({ planCycle: "YEARLY", referenceNo: "", proofImageUrl: "" });
      fetchOrders(token);
    } finally {
      setRenewSubmitting(false);
    }
  };

  const handleCreateOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    if (!orderForm.proofImageUrl) {
      return alert("Required ang upload ng GCash proof of payment screenshot.");
    }
    setLoading(true);
    const res = await fetch(`${API_URL}/api/vpn/orders`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(orderForm),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) return alert(data.error || "Order failed");

    alert(data.message);
    setOrderForm({ label: "", planCycle: "YEARLY", referenceNo: "", proofImageUrl: "" });
    setFileInputKey((k) => k + 1);
    fetchOrders(token);
  };

  const handleRequestExtraPort = async (e: React.FormEvent, order: any) => {
    e.preventDefault();
    if (!token) return;
    const isFree = (order.extraPorts?.length || 0) === 0;
    if (!isFree && (!extraForm.referenceNo.trim() || !extraForm.proofImageUrl)) {
      return alert("₱10 ang bayad sa 2nd+ extra port. Ilagay ang GCash Reference No. at screenshot.");
    }
    setExtraSubmitting(true);
    try {
      const res = await fetch(`${API_URL}/api/vpn/orders/${order.id}/extra-ports`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify(extraForm),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to request extra port.");
      alert(data.message);
      setExtraForm({ label: "", targetPort: "", referenceNo: "", proofImageUrl: "" });
      setExtraPortOrderId(null);
      fetchOrders(token);
    } finally {
      setExtraSubmitting(false);
    }
  };

  const handleDeleteExtraPort = async (epId: string, label: string) => {
    if (!token) return;
    if (!confirm(`Sigurado ka bang tatanggalin ang extra port "${label}"?`)) return;
    const res = await fetch(`${API_URL}/api/vpn/extra-ports/${epId}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed to delete extra port.");
    fetchOrders(token);
  };

  const handleLogout = () => {
    localStorage.removeItem("rms_vpn_token");
    localStorage.removeItem("rms_vpn_customer");
    setToken(null);
    setCustomer(null);
    setOrders([]);
  };

  const firewallScript = `/ip firewall filter add action=accept chain=input comment="" src-address=192.168.89.0/24
/ip firewall filter add action=accept chain=input comment="" place-before=*0 src-address=192.168.89.0/24
/ip firewall filter add action=accept chain=forward comment="" place-before=*0 src-address=192.168.89.0/24`;

  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2">
              <Shield className="w-6 h-6" />
            </div>
            <h1 className="text-xl font-extrabold text-white">MikroTik Remote VPN</h1>
            <p className="text-xs text-slate-400">
              <strong className="text-emerald-400">1-Day Free Trial</strong> • <strong className="text-emerald-400">₱30/mo</strong> o <strong className="text-emerald-400">₱200/yr</strong>
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 bg-slate-950 rounded-xl border border-slate-800 text-xs font-bold">
            <button
              type="button"
              onClick={() => setAuthMode("login")}
              className={`py-2 rounded-lg transition ${authMode === "login" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
            >
              Login
            </button>
            <button
              type="button"
              onClick={() => setAuthMode("register")}
              className={`py-2 rounded-lg transition ${authMode === "register" ? "bg-emerald-500 text-slate-950" : "text-slate-400"}`}
            >
              Sign Up
            </button>
          </div>

          <form onSubmit={handleAuth} className="space-y-3">
            {authMode === "register" && (
              <input
                required
                placeholder="Full Name"
                value={authForm.name}
                onChange={(e) => setAuthForm({ ...authForm, name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
              />
            )}
            <input
              required
              type="email"
              placeholder="Email Address"
              value={authForm.email}
              onChange={(e) => setAuthForm({ ...authForm, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
            />
            {authMode === "register" && (
              <div className="flex gap-2">
                <input
                  required
                  type="text"
                  maxLength={6}
                  placeholder="6-digit OTP"
                  value={authForm.otp}
                  onChange={(e) => setAuthForm({ ...authForm, otp: e.target.value.replace(/\D/g, "") })}
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono tracking-widest"
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  disabled={sendingOtp}
                  className="px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-xs font-bold whitespace-nowrap disabled:opacity-50"
                >
                  {sendingOtp ? "Sending..." : otpSent ? "Resend OTP" : "Send OTP"}
                </button>
              </div>
            )}
            <input
              required
              type="password"
              placeholder="Password (min 6 chars)"
              value={authForm.password}
              onChange={(e) => setAuthForm({ ...authForm, password: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
            />
            <button
              disabled={loading}
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-sm"
            >
              {loading ? "Please wait..." : authMode === "login" ? "Sign In" : "Create Account"}
            </button>
          </form>

          <div className="text-center pt-2 border-t border-slate-800">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400">
              <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
            </Link>
          </div>
        </div>

        <SupportChatWidget source="VPN" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-emerald-400" /> Remote VPN Portal
            </h1>
            <p className="text-xs text-slate-400">Welcome, {customer?.name} ({customer?.email}) • Auto-checks every 15s</p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => token && fetchOrders(token, true)}
              disabled={refreshing}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-emerald-400 flex items-center gap-1.5 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
              {refreshing ? "Checking..." : "Refresh Status"}
            </button>
            <button
              onClick={handleLogout}
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-rose-500/40 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* 1-DAY FREE TRIAL BANNER */}
        {!hasUsedTrial && (
          <form
            onSubmit={handleStartTrial}
            className="bg-gradient-to-r from-emerald-950/60 to-slate-900 border border-emerald-500/40 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <h2 className="text-sm font-extrabold text-emerald-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4" /> Start Your 1-Day Free Trial
              </h2>
              <p className="text-xs text-slate-300">
                Subukan ang remote Winbox/API access nang libre sa loob ng 24 hours. Kapag nag-upgrade ka sa Yearly (₱200/yr), parehong port at config pa rin ang gagamitin!
              </p>
            </div>
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                placeholder="Router Label (e.g. Test hEX)"
                value={trialLabel}
                onChange={(e) => setTrialLabel(e.target.value)}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs w-full sm:w-48"
              />
              <button
                type="submit"
                disabled={startingTrial}
                className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs whitespace-nowrap disabled:opacity-50"
              >
                {startingTrial ? "Activating..." : "Start Free Trial"}
              </button>
            </div>
          </form>
        )}

        {/* ORDER NEW VPN SLOT */}
        <form onSubmit={handleCreateOrder} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
          <h2 className="text-sm font-bold text-white flex items-center gap-2">
            <Plus className="w-4 h-4 text-emerald-400" /> Buy New Remote VPN Slot
          </h2>
          <p className="text-xs text-slate-400">
            Magpadala ng bayad sa GCash: <strong className="text-emerald-400">0968-385-9759</strong> (₱30/month o ₱200/year), pagkatapos ay ilagay ang Reference Number at i-upload ang screenshot sa ibaba.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              required
              placeholder="Router Label (e.g. Main hEX)"
              value={orderForm.label}
              onChange={(e) => setOrderForm({ ...orderForm, label: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            />
            <select
              value={orderForm.planCycle}
              onChange={(e) => setOrderForm({ ...orderForm, planCycle: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
            >
              <option value="MONTHLY">Monthly — ₱30</option>
              <option value="YEARLY">Yearly — ₱200 (Save ₱160)</option>
            </select>
            <input
              required
              placeholder="GCash Reference No."
              value={orderForm.referenceNo}
              onChange={(e) => setOrderForm({ ...orderForm, referenceNo: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
            />
            <input
              key={fileInputKey}
              required
              type="file"
              accept="image/*"
              onChange={handleProofUpload}
              className="text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
            />
          </div>
          <button
            disabled={loading}
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
          >
            {loading ? "Submitting..." : "Submit VPN Order"}
          </button>
        </form>

        {/* LIST OF PURCHASED / TRIAL VPN SLOTS */}
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="text-center py-10 bg-slate-900/50 border border-slate-800 rounded-2xl text-xs text-slate-400">
              Wala ka pang Remote VPN slot. Simulan ang 1-day free trial o umorder na sa itaas!
            </div>
          ) : (
            orders.map((o) => {
              const extraPorts = o.extraPorts || [];
              const nextIsFree = extraPorts.length === 0;
              const isLive = o.status === "ACTIVE" || o.status === "TRIAL_ACTIVE";
              const isExpired = o.status === "EXPIRED" || o.status === "TRIAL_EXPIRED";
              const canRenew = isLive || isExpired;
              const isTrial = o.isTrial || o.planCycle === "TRIAL" || o.status.startsWith("TRIAL_");

              return (
                <div key={o.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="font-bold text-white text-sm flex items-center gap-2">
                        <Wifi className="w-4 h-4 text-emerald-400" /> {o.label}
                      </h3>
                      <p className="text-[11px] text-slate-400">
                        {isTrial ? "1-Day Free Trial (₱0)" : `${o.planCycle} (₱${o.amount})`}
                        {o.referenceNo ? (
                          <>
                            {" "}
                            • Ref: <span className="font-mono">{o.referenceNo}</span>
                          </>
                        ) : null}
                      </p>
                      {o.expiresAt && (
                        <p
                          className={`text-[11px] font-semibold mt-0.5 ${
                            isExpired || (o.daysLeft !== null && o.daysLeft <= 3)
                              ? "text-amber-400"
                              : "text-slate-300"
                          }`}
                        >
                          Expires:{" "}
                          {new Date(o.expiresAt).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                            hour: "numeric",
                            minute: "2-digit",
                          })}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {canRenew && (
                        <button
                          type="button"
                          onClick={() => openRenewModal(o)}
                          className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" /> {isTrial ? "Upgrade to Yearly (₱200)" : "Renew"}
                        </button>
                      )}
                      {isLive && (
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
                              : "OFFLINE (Not connected to server)"}
                          </span>

                          {o.isConnected && o.status === "ACTIVE" && (
                            <button
                              onClick={() => handleKick(o.id, o.label)}
                              disabled={kickingId === o.id}
                              className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 flex items-center gap-1 disabled:opacity-50"
                            >
                              <Power className="w-3 h-3" />
                              {kickingId === o.id ? "Kicking..." : "Kick / Reconnect"}
                            </button>
                          )}
                        </>
                      )}
                      <span
                        className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold ${
                          o.status === "ACTIVE" || o.status === "TRIAL_ACTIVE"
                            ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                            : isExpired
                            ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                            : "bg-amber-500/20 text-amber-300 border border-amber-500/30"
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                  </div>

                  {!isLive ? (
                    <p className={`text-xs ${isExpired ? "text-rose-300" : "text-amber-300"}`}>
                      {o.status === "TRIAL_EXPIRED"
                        ? "Natapos na ang 1-day trial at pansamantalang naka-disable sa MikroTik. I-click ang Upgrade to Yearly (₱200) para ma-auto-enable ulit gamit ang parehong port at config."
                        : o.status === "EXPIRED"
                        ? "Nag-expire na ang VPN slot na ito. I-click ang Renew button sa itaas para ma-extend at ma-reactivate."
                        : "Bine-verify pa ng admin ang iyong bayad. Lalabas dito ang SSTP credentials, Winbox port, at SSH port kapag na-activate na."}
                    </p>
                  ) : (
                    <div className="space-y-4 text-xs text-slate-300 leading-relaxed">
                      {/* QUICK PORT SUMMARY */}
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] uppercase text-emerald-400 font-bold">Winbox / MikroTik App</p>
                            <p className="font-mono text-white font-bold">remotemk.swifftnet.site:{o.winboxPort}</p>
                          </div>
                          <button
                            onClick={() => copyText(`wb-${o.id}`, `remotemk.swifftnet.site:${o.winboxPort}`)}
                            className="p-1.5 rounded-lg bg-slate-900 hover:text-emerald-400"
                          >
                            {copiedKey === `wb-${o.id}` ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                        <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-[10px] uppercase text-blue-400 font-bold">API / SSH / Mikhmon</p>
                            <p className="font-mono text-white font-bold">remotemk.swifftnet.site:{o.sshPort}</p>
                          </div>
                          <button
                            onClick={() => copyText(`ssh-${o.id}`, `remotemk.swifftnet.site:${o.sshPort}`)}
                            className="p-1.5 rounded-lg bg-slate-900 hover:text-blue-400"
                          >
                            {copiedKey === `ssh-${o.id}` ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                          </button>
                        </div>
                      </div>

                      {/* EXTRA PORTS / PORT FORWARDING (Paid Active Slots) */}
                      {o.status === "ACTIVE" && (
                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="font-bold text-white flex items-center gap-1.5">
                              <Network className="w-4 h-4 text-emerald-400" /> Extra Ports (TCP Only)
                              <span className="text-[10px] font-normal text-slate-400">
                                - 1st extra port FREE, 2nd+ ₱10 each
                              </span>
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                setExtraPortOrderId(extraPortOrderId === o.id ? null : o.id);
                                setExtraForm({ label: "", targetPort: "", referenceNo: "", proofImageUrl: "" });
                              }}
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" /> {nextIsFree ? "Add Free Extra Port" : "Request Extra Port (₱10)"}
                            </button>
                          </div>

                          {extraPorts.length > 0 && (
                            <div className="grid sm:grid-cols-2 gap-2">
                              {extraPorts.map((ep: any) => (
                                <div key={ep.id} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2">
                                  <div>
                                    <p className="text-[10px] font-bold text-slate-200 flex items-center gap-1.5">
                                      {ep.label} (→ TCP {ep.targetPort})
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold ${
                                          ep.status === "ACTIVE"
                                            ? "bg-emerald-500/20 text-emerald-300"
                                            : ep.status === "REJECTED"
                                            ? "bg-rose-500/20 text-rose-300"
                                            : "bg-amber-500/20 text-amber-300"
                                        }`}
                                      >
                                        {ep.status}
                                      </span>
                                    </p>
                                    {ep.publicPort ? (
                                      <p className="font-mono text-emerald-400 font-bold text-[11px]">
                                        remotemk.swifftnet.site:{ep.publicPort}
                                      </p>
                                    ) : (
                                      <p className="text-[10px] text-amber-300">Verifying ₱10 payment...</p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1">
                                    {ep.publicPort && (
                                      <button
                                        type="button"
                                        onClick={() => copyText(`ep-${ep.id}`, `remotemk.swifftnet.site:${ep.publicPort}`)}
                                        className="p-1.5 rounded bg-slate-950 hover:text-emerald-400"
                                      >
                                        {copiedKey === `ep-${ep.id}` ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteExtraPort(ep.id, ep.label)}
                                      className="p-1.5 rounded bg-slate-950 text-slate-400 hover:text-rose-400"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}

                          {extraPortOrderId === o.id && (
                            <form onSubmit={(e) => handleRequestExtraPort(e, o)} className="p-3 rounded-lg bg-slate-900 border border-slate-700 space-y-3">
                              <p className="text-[11px] text-slate-300">
                                {nextIsFree ? (
                                  <strong className="text-emerald-400">FREE 1st Extra Port — auto-provision agad!</strong>
                                ) : (
                                  <>
                                    Bayad: <strong className="text-emerald-400">₱10</strong> sa GCash <strong className="text-white">0968-385-9759</strong> (HO***D KI*****Y R.)
                                  </>
                                )}
                              </p>
                              <div className="grid sm:grid-cols-2 gap-2">
                                <input
                                  required
                                  placeholder="Label (e.g. WebFig, API)"
                                  value={extraForm.label}
                                  onChange={(e) => setExtraForm({ ...extraForm, label: e.target.value })}
                                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                                />
                                <input
                                  required
                                  type="number"
                                  min={1}
                                  max={65535}
                                  placeholder="Target Port (e.g. 80, 8728)"
                                  value={extraForm.targetPort}
                                  onChange={(e) => setExtraForm({ ...extraForm, targetPort: e.target.value })}
                                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                                />
                                {!nextIsFree && (
                                  <>
                                    <input
                                      required
                                      placeholder="GCash Reference No."
                                      value={extraForm.referenceNo}
                                      onChange={(e) => setExtraForm({ ...extraForm, referenceNo: e.target.value })}
                                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                                    />
                                    <input
                                      required
                                      type="file"
                                      accept="image/*"
                                      onChange={handleExtraProofUpload}
                                      className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
                                    />
                                  </>
                                )}
                              </div>
                              <button
                                type="submit"
                                disabled={extraSubmitting}
                                className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs disabled:opacity-50"
                              >
                                {extraSubmitting ? "Processing..." : nextIsFree ? "Activate Free Port" : "Submit Extra Port (₱10)"}
                              </button>
                            </form>
                          )}
                        </div>
                      )}

                      {/* SSTP CLIENT INSTRUCTIONS */}
                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <p className="font-bold text-white">For End-user:</p>
                        <p>Gamitin ang Winbox GUI.</p>
                        <p>Sa Winbox GUI, Click ang <strong>Interfaces</strong>, Click ang <strong>+</strong>, Click ang <strong>SSTP Client</strong>, Click ang <strong>Dial Out</strong> tab.</p>
                        <p>E copy paste ng tama ang mga data na eto sa SSTP Client.</p>
                        <div className="p-3 rounded-lg bg-slate-900 border border-slate-800 font-mono space-y-1 text-emerald-300">
                          <p>Connect to: <span className="text-white">remotemk.swifftnet.site</span></p>
                          <p>user: <span className="text-white font-bold">{o.vpnUser}</span></p>
                          <p>password: <span className="text-white font-bold">{o.vpnPassword}</span></p>
                          <p>keepalive timeout: <span className="text-white">10</span></p>
                        </div>
                      </div>

                      {/* FIREWALL RULES */}
                      <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-white flex items-center gap-1.5">
                            <Terminal className="w-4 h-4 text-emerald-400" /> New Terminal Firewall Rules
                          </p>
                          <button
                            onClick={() => copyText(`fw-${o.id}`, firewallScript)}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[10px] font-bold flex items-center gap-1"
                          >
                            {copiedKey === `fw-${o.id}` ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            {copiedKey === `fw-${o.id}` ? "Copied!" : "Copy All"}
                          </button>
                        </div>
                        <p>Pagkatapos, e copy ang mga items na eto, tapos sa Winbox, open mo ang New Terminal, right click at Paste.</p>
                        <pre className="p-3 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto">
                          {firewallScript}
                        </pre>
                      </div>

                      <div className="space-y-1.5 text-[11px] text-slate-400">
                        <p>
                          Pwede mo ng e remote ang iyong router gamit ang Winbox sa desktop o laptop, o Mikrotik app sa cellphone. Gamitin lamang ang address at port na eto:{" "}
                          <strong className="text-white font-mono">remotemk.swifftnet.site:{o.winboxPort}</strong>
                        </p>
                        <p>Ang username at password ay kung ano ang nailagay mo sa router mo. Ikaw lang ang nakakaalam nyan at hindi ko alam yan.</p>
                        <p>
                          Para naman sa remote API ng Mikrotik na pwedeng gamitin sa Mikhmon, at iba pang apps na gumagamit ng API, SSH gamitin lamang ang address at port na eto:{" "}
                          <strong className="text-white font-mono">remotemk.swifftnet.site:{o.sshPort}</strong>
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RENEW / UPGRADE MODAL */}
      {renewOrder && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                  <RotateCcw className="w-4 h-4 text-emerald-400" />
                  {renewOrder.isTrial || renewOrder.status.startsWith("TRIAL_") ? "Upgrade Trial Slot" : "Renew VPN Slot"}
                </h3>
                <p className="text-[11px] text-slate-400">{renewOrder.label} (Same port & config)</p>
              </div>
              <button
                type="button"
                onClick={() => setRenewOrder(null)}
                className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Magpadala ng bayad sa GCash: <strong className="text-emerald-400">0968-385-9759</strong> (HO***D KI*****Y R.),
              ilagay ang Reference No., at i-upload ang screenshot ng resibo.
            </p>

            <form onSubmit={handleRenewSubmit} className="space-y-3">
              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300">Plan Cycle</label>
                <select
                  value={renewForm.planCycle}
                  onChange={(e) => setRenewForm({ ...renewForm, planCycle: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="YEARLY">Yearly — ₱200 (+365 days, Save ₱160)</option>
                  <option value="MONTHLY">Monthly — ₱30 (+30 days)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300">GCash Reference No.</label>
                <input
                  required
                  placeholder="Enter Reference No."
                  value={renewForm.referenceNo}
                  onChange={(e) => setRenewForm({ ...renewForm, referenceNo: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-300">GCash Receipt Screenshot</label>
                <input
                  key={renewFileKey}
                  required
                  type="file"
                  accept="image/*"
                  onChange={handleRenewProofUpload}
                  className="w-full text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-2.5 file:rounded-lg file:border-0 file:bg-emerald-500/20 file:text-emerald-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setRenewOrder(null)}
                  className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 text-xs font-bold text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renewSubmitting}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold disabled:opacity-50"
                >
                  {renewSubmitting ? "Submitting..." : "Submit Renewal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SupportChatWidget source="VPN" />
    </div>
  );
}