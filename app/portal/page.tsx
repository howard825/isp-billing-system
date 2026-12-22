"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import {
  Wifi,
  WifiOff,
  Receipt,
  Upload,
  LifeBuoy,
  LogOut,
  ShieldCheck,
  CheckCircle2,
  Clock,
  ExternalLink,
  RefreshCw,
  Router,
  Smartphone,
  RotateCcw,
} from "lucide-react";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const MAIN_DOMAINS = ["swifftnet.site", "www.swifftnet.site", "localhost", "127.0.0.1"];

export default function ClientPortalPage() {
  const [accountNumber, setAccountNumber] = useState("");
  const [phoneLast4, setPhoneLast4] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [token, setToken] = useState<string | null>(null);
  const [sub, setSub] = useState<any>(null);
  const [checkingConn, setCheckingConn] = useState(false);

  // White-label custom domain branding
  const [tenantBrand, setTenantBrand] = useState<any>(null);
  const [isCustomDomain, setIsCustomDomain] = useState(false);

  // Payment Proof Form
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [payAmount, setPayAmount] = useState("");
  const [payMethod, setPayMethod] = useState("GCASH");
  const [refNo, setRefNo] = useState("");
  const [proofBase64, setProofBase64] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  // Support Ticket Form
  const [ticketCategory, setTicketCategory] = useState("LOS / Red Light Blinking");
  const [ticketDesc, setTicketDesc] = useState("");
  const [submittingTicket, setSubmittingTicket] = useState(false);

  // Modem / WiFi (GenieACS TR-069)
  const [wifiInfo, setWifiInfo] = useState<any>(null);
  const [wifiLoading, setWifiLoading] = useState(false);
  const [wifiError, setWifiError] = useState("");
  const [newSsid, setNewSsid] = useState("");
  const [newWifiPass, setNewWifiPass] = useState("");
  const [savingWifi, setSavingWifi] = useState(false);
  const [rebooting, setRebooting] = useState(false);

  useEffect(() => {
    const hostname = window.location.hostname.toLowerCase().replace(/^www\./, "");
    const main = MAIN_DOMAINS.includes(hostname) || hostname.endsWith(".vercel.app");

    if (!main) {
      setIsCustomDomain(true);
      fetch(`${API_BASE}/api/public/tenant-by-domain?domain=${encodeURIComponent(hostname)}`)
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) setTenantBrand(data);
        })
        .catch(() => {});
    }

    const savedCreds = localStorage.getItem("rms_portal_creds");
    if (savedCreds) {
      const { acct, last4 } = JSON.parse(savedCreds);
      setAccountNumber(acct);
      setPhoneLast4(last4);
      performLogin(acct, last4, true);
    }
  }, []);

  const checkLiveConnection = async (jwtToken: string) => {
    setCheckingConn(true);
    try {
      const res = await fetch(`${API_BASE}/api/portal/connection-status`, {
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      const data = await res.json();
      setSub((prev: any) => (prev ? { ...prev, connection: data } : prev));
    } catch {
      setSub((prev: any) =>
        prev
          ? {
              ...prev,
              connection: { state: "ROUTER_UNREACHABLE", online: false },
            }
          : prev
      );
    } finally {
      setCheckingConn(false);
    }
  };

  const fetchWifiInfo = async (jwtToken: string) => {
    setWifiLoading(true);
    setWifiError("");
    try {
      const res = await fetch(`${API_BASE}/api/portal/wifi-info`, {
        headers: { Authorization: `Bearer ${jwtToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setWifiError(data.error || "Hindi ma-load ang modem info.");
        setWifiInfo(null);
      } else {
        setWifiInfo(data);
        if (data.ssid24) setNewSsid(data.ssid24);
      }
    } catch {
      setWifiError("Hindi makakonekta sa remote modem service.");
      setWifiInfo(null);
    } finally {
      setWifiLoading(false);
    }
  };

  const performLogin = async (acct: string, last4: string, silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE}/api/portal/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountNumber: acct, phoneLast4: last4 }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (!silent) setError(data.error || "Login failed.");
        localStorage.removeItem("rms_portal_creds");
      } else {
        setToken(data.token);
        setSub(data.subscriber);
        localStorage.setItem("rms_portal_creds", JSON.stringify({ acct, last4 }));
        const firstUnpaid = (data.subscriber?.invoices || []).find((i: any) => i.status !== "PAID");
        if (firstUnpaid) {
          setSelectedInvoiceId(firstUnpaid.id);
          setPayAmount(String(firstUnpaid.amount));
        }
        checkLiveConnection(data.token);
        fetchWifiInfo(data.token);
      }
    } catch {
      if (!silent) setError("Hindi makakonekta sa billing server.");
    } finally {
      setLoading(false);
    }
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    performLogin(accountNumber, phoneLast4);
  };

  const handleLogout = () => {
    localStorage.removeItem("rms_portal_creds");
    setToken(null);
    setSub(null);
    setWifiInfo(null);
    setPhoneLast4("");
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setProofBase64(String(reader.result || ""));
    reader.readAsDataURL(file);
  };

  const handleProofSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmittingPay(true);
    const res = await fetch(`${API_BASE}/api/portal/submit-proof`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        invoiceId: selectedInvoiceId || null,
        amount: Number(payAmount),
        method: payMethod,
        referenceNo: refNo,
        proofUrl: proofBase64 || null,
      }),
    });
    const data = await res.json();
    setSubmittingPay(false);
    alert(data.message || data.error);
    if (res.ok) {
      setRefNo("");
      setProofBase64("");
      performLogin(accountNumber, phoneLast4, true);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSubmittingTicket(true);
    const res = await fetch(`${API_BASE}/api/portal/tickets`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ category: ticketCategory, description: ticketDesc }),
    });
    const data = await res.json();
    setSubmittingTicket(false);
    alert(data.message || data.error);
    if (res.ok) {
      setTicketDesc("");
      performLogin(accountNumber, phoneLast4, true);
    }
  };

  const handleWifiUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSavingWifi(true);
    try {
      const res = await fetch(`${API_BASE}/api/portal/wifi-update`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          ssid: newSsid.trim(),
          password: newWifiPass || undefined,
        }),
      });
      const data = await res.json();
      alert(data.message || data.error);
      if (res.ok) {
        setNewWifiPass("");
        fetchWifiInfo(token);
      }
    } catch {
      alert("Hindi ma-update ang WiFi settings.");
    } finally {
      setSavingWifi(false);
    }
  };

  const handleRebootModem = async () => {
    if (!token) return;
    if (!confirm("Sigurado ka bang gusto mong i-reboot ang modem mo? Mawawala ang internet sa loob ng 1–2 minutes.")) {
      return;
    }
    setRebooting(true);
    try {
      const res = await fetch(`${API_BASE}/api/portal/onu-reboot`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      alert(data.message || data.error);
    } catch {
      alert("Hindi maipadala ang reboot command.");
    } finally {
      setRebooting(false);
    }
  };

  const unpaidTotal = (sub?.invoices || [])
    .filter((inv: any) => inv.status !== "PAID")
    .reduce((sum: number, inv: any) => sum + Number(inv.amount || 0), 0);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {isCustomDomain ? (
        <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur px-4 py-3">
          <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              {tenantBrand?.logoUrl && (
                <img
                  src={tenantBrand.logoUrl}
                  alt={tenantBrand.companyName || "ISP Logo"}
                  className="h-9 w-auto rounded-lg object-contain"
                />
              )}
              <div>
                <p className="font-bold text-white text-sm leading-tight">
                  {tenantBrand?.companyName || sub?.tenant?.companyName || "Subscriber Portal"}
                </p>
                <p className="text-[11px] text-slate-400">Client Self-Service Portal</p>
              </div>
            </div>
            <Link
              href="/login"
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-200 transition"
            >
              Admin Login
            </Link>
          </div>
        </header>
      ) : (
        <Navbar />
      )}

      {!sub ? (
        <div className="max-w-md mx-auto px-4 py-14">
          <form
            onSubmit={handleLoginSubmit}
            className="bg-slate-900 border border-slate-800 rounded-3xl p-7 space-y-5 shadow-2xl"
          >
            <div className="text-center space-y-1.5">
              {tenantBrand?.logoUrl ? (
                <img
                  src={tenantBrand.logoUrl}
                  alt={tenantBrand.companyName || "ISP Logo"}
                  className="h-14 w-auto mx-auto rounded-xl object-contain mb-2"
                />
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center mx-auto">
                  <ShieldCheck className="w-6 h-6" />
                </div>
              )}
              <h1 className="text-xl font-bold text-white">
                {tenantBrand?.companyName || "Subscriber Self-Service Portal"}
              </h1>
              <p className="text-xs text-slate-400">
                Mag-log in gamit ang iyong <strong>Account Number</strong> at huling <strong>4 na numero ng cellphone</strong>.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs text-center">
                {error}
              </div>
            )}

            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">Account Number</label>
                <input
                  required
                  placeholder="e.g. RMS-0001"
                  value={accountNumber}
                  onChange={(e) => setAccountNumber(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-slate-300 block mb-1">
                  Last 4 Digits of Registered Phone
                </label>
                <input
                  required
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="••••"
                  value={phoneLast4}
                  onChange={(e) => setPhoneLast4(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono tracking-widest"
                />
              </div>
            </div>

            <button
              disabled={loading}
              type="submit"
              className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm transition"
            >
              {loading ? "Verifying Account..." : "Access My Account"}
            </button>
          </form>
        </div>
      ) : (
        <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
          {/* HEADER SUMMARY CARD */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
            <div>
              <p className="text-xs text-emerald-400 font-bold uppercase tracking-wider">
                {sub.tenant?.companyName || tenantBrand?.companyName || "ISP Subscriber Portal"} • {sub.branch?.name}
              </p>
              <h1 className="text-2xl font-bold text-white mt-0.5">{sub.fullName}</h1>
              <p className="text-xs text-slate-400 mt-0.5">
                Account: <span className="font-mono text-slate-200">{sub.accountNumber}</span> • Plan:{" "}
                <span className="text-white font-semibold">{sub.plan?.name}</span> (Due every {sub.billingDay}th)
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <div className="inline-flex items-center gap-2">
                  {checkingConn || sub.connection?.checking ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold">
                      <span className="w-2 h-2 rounded-full bg-slate-400 animate-pulse" />
                      Checking live status...
                    </span>
                  ) : sub.connection?.state === "ONLINE" || sub.connection?.online ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 text-emerald-400 text-xs font-bold">
                      <Wifi className="w-3.5 h-3.5" /> Modem Online {sub.connection.uptime ? `(${sub.connection.uptime})` : ""}
                    </span>
                  ) : sub.connection?.state === "ROUTER_UNREACHABLE" ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 text-xs font-bold">
                      <WifiOff className="w-3.5 h-3.5" /> Router Offline / Status Unavailable
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 text-rose-400 text-xs font-bold">
                      <WifiOff className="w-3.5 h-3.5" /> Modem Offline
                      {sub.connection?.lastLoggedOut ? ` • ${sub.connection.lastLoggedOut}` : ""}
                    </span>
                  )}

                  <button
                    type="button"
                    onClick={() => token && checkLiveConnection(token)}
                    disabled={checkingConn}
                    title="Refresh live connection status"
                    className="p-1.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-400 hover:text-white disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingConn ? "animate-spin" : ""}`} />
                  </button>
                </div>

                <p className="text-[11px] text-slate-400 mt-1">
                  Account Status:{" "}
                  <strong className={sub.status === "ACTIVE" ? "text-emerald-400" : "text-rose-400"}>
                    {sub.status}
                  </strong>
                </p>
              </div>

              <button
                onClick={handleLogout}
                title="Logout"
                className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:text-rose-400 text-slate-400"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* BALANCE & BILLING SUMMARY */}
          <div className="grid md:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-400">Total Unpaid Balance</p>
              <p className={`text-2xl font-bold mt-1 ${unpaidTotal > 0 ? "text-rose-400" : "text-emerald-400"}`}>
                ₱{unpaidTotal.toFixed(2)}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-400">Advance Credit Balance</p>
              <p className="text-2xl font-bold text-emerald-400 mt-1">₱{Number(sub.balance || 0).toFixed(2)}</p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
              <p className="text-xs text-slate-400">Branch GCash Number</p>
              <p className="text-lg font-bold text-white font-mono mt-1">
                {sub.branch?.gcashNumber || "Contact Admin"}
              </p>
            </div>
          </div>

          {/* MY MODEM & WIFI (REMOTE TR-069 / GENIEACS) */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-bold text-white text-sm flex items-center gap-2">
                <Router className="w-4 h-4 text-emerald-400" /> My Modem & WiFi
              </h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => token && fetchWifiInfo(token)}
                  disabled={wifiLoading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${wifiLoading ? "animate-spin" : ""}`} />
                  Refresh Modem
                </button>
                {wifiInfo && (
                  <button
                    type="button"
                    onClick={handleRebootModem}
                    disabled={rebooting}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-xs font-semibold text-rose-300 hover:bg-rose-500/25 disabled:opacity-50"
                  >
                    <RotateCcw className={`w-3.5 h-3.5 ${rebooting ? "animate-spin" : ""}`} />
                    {rebooting ? "Rebooting..." : "Reboot Modem"}
                  </button>
                )}
              </div>
            </div>

            {wifiLoading && !wifiInfo ? (
              <p className="text-xs text-slate-400">Checking modem WiFi & connected devices...</p>
            ) : wifiError ? (
              <p className="text-xs text-slate-500">{wifiError}</p>
            ) : wifiInfo ? (
              <div className="grid lg:grid-cols-2 gap-5">
                {/* Connected Devices */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-400">
                      Model: <strong className="text-slate-200">{wifiInfo.model}</strong>
                      {wifiInfo.rxPower ? ` • RX: ${wifiInfo.rxPower}` : ""}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 font-bold">
                      <Smartphone className="w-3 h-3" /> {wifiInfo.connectedCount} Connected
                    </span>
                  </div>

                  <div className="space-y-1.5 max-h-48 overflow-y-auto">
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

                {/* Change WiFi SSID / Password */}
                <form onSubmit={handleWifiUpdate} className="space-y-3">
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
                    placeholder="New WiFi Password (min 8 chars, leave blank to keep)"
                    value={newWifiPass}
                    onChange={(e) => setNewWifiPass(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                  />
                  <button
                    disabled={savingWifi}
                    type="submit"
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs disabled:opacity-50"
                  >
                    {savingWifi ? "Updating WiFi..." : "Save & Apply WiFi Settings"}
                  </button>
                </form>
              </div>
            ) : null}
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            {/* INVOICES & STATEMENT OF ACCOUNT */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-white text-sm flex items-center gap-2">
                <Receipt className="w-4 h-4 text-emerald-400" /> Monthly Bills & Statements
              </h2>
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {(sub.invoices || []).map((inv: any) => (
                  <div
                    key={inv.id}
                    onClick={() => {
                      if (inv.status !== "PAID") {
                        setSelectedInvoiceId(inv.id);
                        setPayAmount(String(inv.amount));
                      }
                    }}
                    className={`p-3.5 rounded-xl bg-slate-950 border flex justify-between items-center text-xs transition ${
                      inv.status !== "PAID"
                        ? "border-amber-500/30 cursor-pointer hover:border-emerald-500/50"
                        : "border-slate-800"
                    }`}
                  >
                    <div>
                      <p className="font-bold text-white font-mono">{inv.invoiceNumber}</p>
                      <p className="text-slate-400">
                        Due: {new Date(inv.dueDate).toLocaleDateString()} • {inv.billingMonth}
                      </p>
                      <a
                        href={`/receipt/${inv.id}`}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-semibold text-emerald-400 hover:text-emerald-300 underline"
                      >
                        <ExternalLink className="w-3 h-3" /> View SI / Statement
                      </a>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-white text-sm">₱{Number(inv.amount).toFixed(2)}</p>
                      <span
                        className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1 ${
                          inv.status === "PAID"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-rose-500/15 text-rose-400"
                        }`}
                      >
                        {inv.status === "PAID" ? <CheckCircle2 className="w-3 h-3" /> : <Clock className="w-3 h-3" />}
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))}
                {(sub.invoices || []).length === 0 && (
                  <p className="text-xs text-slate-500">Wala pang billing statement records.</p>
                )}
              </div>
            </div>

            {/* SUBMIT PAYMENT PROOF */}
            <form onSubmit={handleProofSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-white text-sm flex items-center gap-2">
                <Upload className="w-4 h-4 text-blue-400" /> Upload GCash / Bank Payment Proof
              </h2>

              <select
                value={selectedInvoiceId}
                onChange={(e) => {
                  setSelectedInvoiceId(e.target.value);
                  const found = (sub.invoices || []).find((i: any) => i.id === e.target.value);
                  if (found) setPayAmount(String(found.amount));
                }}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="">Advance Payment / General Balance</option>
                {(sub.invoices || [])
                  .filter((i: any) => i.status !== "PAID")
                  .map((i: any) => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNumber} — ₱{Number(i.amount).toFixed(2)}
                    </option>
                  ))}
              </select>

              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  type="number"
                  step="0.01"
                  placeholder="Amount Paid (₱)"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                />
                <select
                  value={payMethod}
                  onChange={(e) => setPayMethod(e.target.value)}
                  className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
                >
                  <option value="GCASH">GCash</option>
                  <option value="MAYA">Maya</option>
                  <option value="BANK">Bank Transfer</option>
                </select>
              </div>

              <input
                required
                placeholder="Reference Number (e.g. 901234567890)"
                value={refNo}
                onChange={(e) => setRefNo(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs font-mono"
              />

              <div>
                <label className="text-[11px] text-slate-400 block mb-1">Attach Receipt Screenshot (Optional)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-slate-200"
                />
              </div>

              <button
                disabled={submittingPay}
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
              >
                {submittingPay ? "Submitting Proof..." : "Submit Payment Proof"}
              </button>
            </form>
          </div>

          {/* SUPPORT TICKETS */}
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={handleTicketSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-white text-sm flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-purple-400" /> Report Line Issue / Request Support
              </h2>
              <select
                value={ticketCategory}
                onChange={(e) => setTicketCategory(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              >
                <option value="LOS / Red Light Blinking">LOS / Red Light Blinking (No Internet)</option>
                <option value="Slow Connection / High Ping">Slow Connection / High Ping</option>
                <option value="Change WiFi Name / Password">Change WiFi Name / Password</option>
                <option value="Modem Relocation / Transfer">Modem Relocation / Transfer</option>
                <option value="Billing Inquiry">Billing Inquiry</option>
              </select>
              <textarea
                required
                rows={3}
                placeholder="Ilagay ang detalye ng concern (e.g. nag-red LOS simula kaninang umaga)..."
                value={ticketDesc}
                onChange={(e) => setTicketDesc(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
              />
              <button
                disabled={submittingTicket}
                type="submit"
                className="w-full py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs"
              >
                {submittingTicket ? "Sending Ticket..." : "Submit Support Ticket"}
              </button>
            </form>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
              <h2 className="font-bold text-white text-sm">My Recent Support Tickets</h2>
              <div className="space-y-2 max-h-56 overflow-y-auto">
                {(sub.tickets || []).map((t: any) => (
                  <div key={t.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-white">{t.category}</span>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.status === "RESOLVED"
                            ? "bg-emerald-500/15 text-emerald-400"
                            : "bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {t.status}
                      </span>
                    </div>
                    <p className="text-slate-400 mt-1">{t.description}</p>
                  </div>
                ))}
                {(sub.tickets || []).length === 0 && (
                  <p className="text-xs text-slate-500">Wala pang support tickets.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}