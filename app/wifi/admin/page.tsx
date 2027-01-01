"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Wifi,
  Plus,
  Copy,
  Check,
  Download,
  Terminal,
  FileCode,
  Ticket,
  Clock,
  BarChart3,
  ArrowLeft,
  RefreshCw,
  LogOut,
  Lock,
  Cpu,
  KeyRound,
  Mail,
  ShieldCheck,
} from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";
const TOKEN_KEY = "pisowifi_admin_token";

export default function PisoWifiAdminPage() {
  // Auth State
  const [token, setToken] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");

  // Dashboard State
  const [sites, setSites] = useState<any[]>([]);
  const [selectedSiteId, setSelectedSiteId] = useState<string>("");
  const [activeTab, setActiveTab] = useState<
    "overview" | "rates" | "vouchers" | "setup" | "vendos"
  >("setup");
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState<string | null>(null);

  // Create Site
  const [showNewSite, setShowNewSite] = useState(false);
  const [siteForm, setSiteForm] = useState({ name: "", address: "", hostSharePercent: "0" });

  // Add Rate
  const [rateForm, setRateForm] = useState({
    label: "1 Hour",
    amountPhp: "5",
    minutes: "60",
    speedLimitDown: "5M",
    speedLimitUp: "5M",
  });

  // Voucher Generator
  const [voucherForm, setVoucherForm] = useState({ rateId: "", count: "10", prefix: "SW" });
  const [generatedVouchers, setGeneratedVouchers] = useState<any[]>([]);
  const [generating, setGenerating] = useState(false);

  // Vendos / ESP Firmware & Licensing
  const [vendos, setVendos] = useState<any[]>([]);
  const [vendoForm, setVendoForm] = useState({
    name: "",
    routerId: "main-router",
    type: "MAIN",
  });
  const [licenseInputs, setLicenseInputs] = useState<Record<string, string>>({});
  const [activatingId, setActivatingId] = useState<string | null>(null);
  const [startingTrial, setStartingTrial] = useState(false);

  // Sales & Setup Script
  const [salesData, setSalesData] = useState<{ totalPhp: number; count: number; sales: any[] }>({
    totalPhp: 0,
    count: 0,
    sales: [],
  });
  const [setupData, setSetupData] = useState<{
    site: { id: string; name: string };
    portalUrl: string;
    walledGardenScript: string;
    loginHtml: string;
  } | null>(null);

  const selectedSite = sites.find((s) => s.id === selectedSiteId) || null;

  const trialExpiresAt = selectedSite?.trialExpiresAt ? new Date(selectedSite.trialExpiresAt) : null;
  const isTrialActive = trialExpiresAt ? trialExpiresAt > new Date() : false;

  // Check saved token on mount
  useEffect(() => {
    const saved =
      localStorage.getItem(TOKEN_KEY) ||
      localStorage.getItem("token") ||
      localStorage.getItem("rms_vpn_token");
    if (saved) setToken(saved);
    setAuthChecked(true);
  }, []);

  const authHeaders = (extra: Record<string, string> = {}) => ({
    ...extra,
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError("");
    setLoginLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: loginEmail, password: loginPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLoginError(data.error || "Invalid email or password.");
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setLoginPassword("");
    } catch {
      setLoginError("Hindi maka-connect sa server. Pakicheck ang internet o API.");
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(TOKEN_KEY);
    setToken(null);
    setSites([]);
    setSelectedSiteId("");
    setVendos([]);
  };

  const copyText = (key: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };

  // Option A: Dual Coin Slot + TB74 Bill Acceptor Firmware Generator
  const buildFirmwareCode = (deviceKey: string, board: "ESP8266" | "ESP32") => {
    const isEsp32 = board === "ESP32";
    return `#include <${isEsp32 ? "WiFi.h" : "ESP8266WiFi.h"}>
#include <${isEsp32 ? "HTTPClient.h" : "ESP8266HTTPClient.h"}>
#include <WiFiClientSecure.h>

// 1. WiFi ng Hotspot / Router
const char* WIFI_SSID = "YOUR_WIFI_SSID";
const char* WIFI_PASS = "YOUR_WIFI_PASSWORD";

// 2. Cloud API + Device Key
const char* API_URL    = "${API_URL}/api/piso/vendo/pulse";
const char* DEVICE_KEY = "${deviceKey}";

// 3. Hardware Pins (NodeMCU ESP8266 / ESP32)
const int COIN_PIN = 14; // D5 sa NodeMCU (Coin Slot Signal)
const int BILL_PIN = 12; // D6 sa NodeMCU (TB74 Bill Acceptor Signal - Pulse mode)

// Multipliers (TB74 default = 1 pulse per PHP 10)
const int COIN_MULTIPLIER = 1;
const int BILL_MULTIPLIER = 10;

volatile int coinPulses = 0;
volatile unsigned long lastCoinMs = 0;

volatile int billPulses = 0;
volatile unsigned long lastBillMs = 0;

const unsigned long COIN_DEBOUNCE_MS = 60;
const unsigned long BILL_DEBOUNCE_MS = 120;
const unsigned long SEND_TIMEOUT_MS  = 500;

void IRAM_ATTR handleCoinPulse() {
  unsigned long now = millis();
  if (now - lastCoinMs > COIN_DEBOUNCE_MS) {
    coinPulses++;
    lastCoinMs = now;
  }
}

void IRAM_ATTR handleBillPulse() {
  unsigned long now = millis();
  if (now - lastBillMs > BILL_DEBOUNCE_MS) {
    billPulses++;
    lastBillMs = now;
  }
}

void sendPulseToCloud(int amountPhp, const char* source) {
  if (WiFi.status() != WL_CONNECTED) return;
  WiFiClientSecure client;
  client.setInsecure();
  HTTPClient http;
  http.begin(client, API_URL);
  http.addHeader("Content-Type", "application/json");
  http.addHeader("x-device-key", DEVICE_KEY);

  String payload = "{\\"amountPhp\\":" + String(amountPhp) + ",\\"source\\":\\"" + String(source) + "\\"}";
  int code = http.POST(payload);
  Serial.println("[CLOUD] " + String(source) + " PHP " + String(amountPhp) + " -> HTTP " + String(code));
  http.end();
}

void setup() {
  Serial.begin(115200);
  pinMode(COIN_PIN, INPUT_PULLUP);
  pinMode(BILL_PIN, INPUT_PULLUP);
  attachInterrupt(digitalPinToInterrupt(COIN_PIN), handleCoinPulse, FALLING);
  attachInterrupt(digitalPinToInterrupt(BILL_PIN), handleBillPulse, FALLING);

  WiFi.begin(WIFI_SSID, WIFI_PASS);
  Serial.print("Connecting");
  while (WiFi.status() != WL_CONNECTED) { delay(400); Serial.print("."); }
  Serial.println("\\nConnected! IP: " + WiFi.localIP().toString());
}

void loop() {
  unsigned long now = millis();

  if (coinPulses > 0 && (now - lastCoinMs > SEND_TIMEOUT_MS)) {
    noInterrupts();
    int totalCoin = coinPulses * COIN_MULTIPLIER;
    coinPulses = 0;
    interrupts();
    sendPulseToCloud(totalCoin, "COIN");
  }

  if (billPulses > 0 && (now - lastBillMs > SEND_TIMEOUT_MS)) {
    noInterrupts();
    int totalBill = billPulses * BILL_MULTIPLIER;
    billPulses = 0;
    interrupts();
    sendPulseToCloud(totalBill, "BILL");
  }
}`;
  };

  const downloadFirmware = (vendoName: string, deviceKey: string, board: "ESP8266" | "ESP32") => {
    const code = buildFirmwareCode(deviceKey, board);
    const blob = new Blob([code], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `SwifftNet_${vendoName.replace(/\s+/g, "_")}_${board}.ino`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadSites = async () => {
    if (!token) return;
    setLoading(true);
    try {
      const res = await fetch(`${API_URL}/api/piso/admin/sites`, {
        headers: authHeaders(),
      });
      if (res.status === 401 || res.status === 403) {
        handleLogout();
        return;
      }
      if (res.ok) {
        const list = await res.json();
        setSites(list);
        if (list.length > 0 && !selectedSiteId) {
          setSelectedSiteId(list[0].id);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const loadSiteDetails = async (siteId: string) => {
    if (!siteId || !token) return;
    try {
      const [salesRes, setupRes, vendosRes] = await Promise.all([
        fetch(`${API_URL}/api/piso/admin/sites/${encodeURIComponent(siteId)}/sales`, {
          headers: authHeaders(),
        }),
        fetch(`${API_URL}/api/piso/admin/sites/${encodeURIComponent(siteId)}/setup-script`, {
          headers: authHeaders(),
        }),
        fetch(`${API_URL}/api/piso/admin/sites/${encodeURIComponent(siteId)}/vendos`, {
          headers: authHeaders(),
        }),
      ]);
      if (salesRes.ok) setSalesData(await salesRes.json());
      if (setupRes.ok) setSetupData(await setupRes.json());
      if (vendosRes.ok) setVendos(await vendosRes.json());
    } catch {}
  };

  useEffect(() => {
    if (token) loadSites();
  }, [token]);

  useEffect(() => {
    if (selectedSiteId && token) {
      loadSiteDetails(selectedSiteId);
      const s = sites.find((x) => x.id === selectedSiteId);
      if (s?.rates?.length > 0 && !voucherForm.rateId) {
        setVoucherForm((prev) => ({ ...prev, rateId: s.rates[0].id }));
      }
    }
  }, [selectedSiteId, sites, token]);

  const handleCreateSite = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/piso/admin/sites`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(siteForm),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed to create site.");
    setShowNewSite(false);
    setSiteForm({ name: "", address: "", hostSharePercent: "0" });
    await loadSites();
    setSelectedSiteId(data.id);
  };

  const handleCreateRate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteId) return;
    const res = await fetch(`${API_URL}/api/piso/admin/sites/${selectedSiteId}/rates`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(rateForm),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed to add rate.");
    alert("Rate added!");
    loadSites();
  };

  const handleGenerateVouchers = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteId || !voucherForm.rateId) {
      return alert("Pumili muna ng rate.");
    }
    setGenerating(true);
    try {
      const res = await fetch(`${API_URL}/api/piso/admin/vouchers/generate`, {
        method: "POST",
        headers: authHeaders({ "Content-Type": "application/json" }),
        body: JSON.stringify({
          siteId: selectedSiteId,
          rateId: voucherForm.rateId,
          count: Number(voucherForm.count),
          prefix: voucherForm.prefix,
        }),
      });
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to generate vouchers.");
      setGeneratedVouchers(data.vouchers || []);
      alert(data.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleCreateVendo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSiteId) return;
    const res = await fetch(`${API_URL}/api/piso/admin/sites/${selectedSiteId}/vendos`, {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify(vendoForm),
    });
    const data = await res.json();
    if (!res.ok) return alert(data.error || "Failed to create vendo.");
    setVendoForm({ name: "", routerId: "main-router", type: "MAIN" });
    loadSiteDetails(selectedSiteId);
  };

  const handleStartTrial = async () => {
    if (!selectedSiteId) return;
    setStartingTrial(true);
    try {
      const res = await fetch(
        `${API_URL}/api/piso/admin/sites/${encodeURIComponent(selectedSiteId)}/start-trial`,
        {
          method: "POST",
          headers: authHeaders(),
        }
      );
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to start free trial.");
      alert("7-Day Free Trial activated!");
      await loadSites();
      await loadSiteDetails(selectedSiteId);
    } finally {
      setStartingTrial(false);
    }
  };

  const handleActivateLicense = async (vendoId: string) => {
    const key = (licenseInputs[vendoId] || "").trim().toUpperCase();
    if (!key) return alert("Ilagay muna ang iyong License Key.");
    setActivatingId(vendoId);
    try {
      const res = await fetch(
        `${API_URL}/api/piso/admin/vendos/${encodeURIComponent(vendoId)}/activate-license`,
        {
          method: "POST",
          headers: authHeaders({ "Content-Type": "application/json" }),
          body: JSON.stringify({ licenseKey: key }),
        }
      );
      const data = await res.json();
      if (!res.ok) return alert(data.error || "Failed to activate license.");
      alert(data.message || "License activated!");
      setLicenseInputs((prev) => ({ ...prev, [vendoId]: "" }));
      await loadSiteDetails(selectedSiteId);
    } finally {
      setActivatingId(null);
    }
  };

  const downloadLoginHtml = () => {
    if (!setupData) return;
    const blob = new Blob([setupData.loginHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "login.html";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (!authChecked) return null;

  // LOGIN SCREEN
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
        <form
          onSubmit={handleLogin}
          className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div className="text-center space-y-1">
            <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <Lock className="w-5 h-5 text-emerald-400" />
            </div>
            <h1 className="text-lg font-extrabold text-white pt-1">PisoWiFi Admin Login</h1>
            <p className="text-xs text-slate-400">
              Mag-sign in gamit ang iyong admin account.
            </p>
          </div>

          {loginError && (
            <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs text-center">
              {loginError}
            </div>
          )}

          <div className="space-y-3">
            <input
              required
              type="email"
              placeholder="Admin Email"
              value={loginEmail}
              onChange={(e) => setLoginEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-emerald-500"
            />
            <input
              required
              type="password"
              placeholder="Password"
              value={loginPassword}
              onChange={(e) => setLoginPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-xs focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs disabled:opacity-50"
          >
            {loginLoading ? "Signing in..." : "Sign In"}
          </button>

          <Link
            href="/wifi"
            className="block text-center text-[11px] text-slate-400 hover:text-emerald-400"
          >
            ← Back to PisoWiFi Portal
          </Link>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div>
            <h1 className="text-lg font-extrabold text-white flex items-center gap-2">
              <Wifi className="w-5 h-5 text-emerald-400" /> PisoWiFi Cloud Admin
            </h1>
            <p className="text-xs text-slate-400">
              Manage sites, rates, vouchers, vendos, licenses, at MikroTik Hotspot setup scripts.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/wifi"
              className="px-3.5 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Portal Preview
            </Link>
            <button
              onClick={() => setShowNewSite(!showNewSite)}
              className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" /> New Site
            </button>
            <button
              onClick={loadSites}
              className="p-2 rounded-xl bg-slate-950 border border-slate-800 text-emerald-400 hover:border-emerald-500/40"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
            </button>
            <button
              onClick={handleLogout}
              className="px-3 py-2 rounded-xl bg-slate-950 border border-rose-500/30 text-rose-400 hover:bg-rose-500/10 text-xs font-bold flex items-center gap-1.5"
              title="Logout"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>
          </div>
        </div>

        {/* Create New Site Form */}
        {showNewSite && (
          <form
            onSubmit={handleCreateSite}
            className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-3"
          >
            <h2 className="text-sm font-bold text-white">Create New PisoWiFi Site</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <input
                required
                placeholder="Site Name (e.g. Tindahan ni Ate)"
                value={siteForm.name}
                onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
              <input
                placeholder="Address (optional)"
                value={siteForm.address}
                onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
              <input
                type="number"
                min={0}
                max={100}
                placeholder="Host Share %"
                value={siteForm.hostSharePercent}
                onChange={(e) => setSiteForm({ ...siteForm, hostSharePercent: e.target.value })}
                className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold"
            >
              Save Site
            </button>
          </form>
        )}

        {/* Site Selector */}
        {sites.length === 0 ? (
          <div className="text-center py-12 bg-slate-900/60 border border-slate-800 rounded-2xl text-xs text-slate-400">
            Wala ka pang PisoWiFi site. I-click ang <strong>New Site</strong> sa itaas para magsimula.
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center gap-2">
              {sites.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSelectedSiteId(s.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                    selectedSiteId === s.id
                      ? "bg-emerald-500/20 border-emerald-500 text-emerald-300"
                      : "bg-slate-900 border-slate-800 text-slate-400 hover:text-white"
                  }`}
                >
                  {s.name}
                </button>
              ))}
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
              {[
                { id: "setup", label: "MikroTik Setup", icon: Terminal },
                { id: "overview", label: "Overview & Sales", icon: BarChart3 },
                { id: "rates", label: "WiFi Rates", icon: Clock },
                { id: "vouchers", label: "Vouchers", icon: Ticket },
                { id: "vendos", label: "Vendos & Firmware", icon: Cpu },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition ${
                    activeTab === tab.id
                      ? "bg-emerald-500 text-slate-950"
                      : "bg-slate-900 text-slate-300 hover:bg-slate-800"
                  }`}
                >
                  <tab.icon className="w-3.5 h-3.5" /> {tab.label}
                </button>
              ))}
            </div>

            {/* TAB: MIKROTIK SETUP */}
            {activeTab === "setup" && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
                <div>
                  <h2 className="text-sm font-extrabold text-white">
                    MikroTik Hotspot Setup — {selectedSite?.name}
                  </h2>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Site ID: <span className="font-mono text-emerald-400">{selectedSiteId}</span>
                  </p>
                </div>

                {!setupData ? (
                  <p className="text-xs text-slate-400">Loading setup script...</p>
                ) : (
                  <>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <Terminal className="w-3.5 h-3.5 text-emerald-400" /> 1. Walled Garden Script (New Terminal)
                        </span>
                        <button
                          type="button"
                          onClick={() => copyText("wg", setupData.walledGardenScript)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-300 text-[11px] font-bold flex items-center gap-1"
                        >
                          {copied === "wg" ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                          {copied === "wg" ? "Copied!" : "Copy Script"}
                        </button>
                      </div>
                      <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-emerald-300 overflow-x-auto">
                        {setupData.walledGardenScript}
                      </pre>
                    </div>

                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                          <FileCode className="w-3.5 h-3.5 text-emerald-400" /> 2. Captive Portal Redirect (login.html)
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => copyText("html", setupData.loginHtml)}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1"
                          >
                            {copied === "html" ? (
                              <Check className="w-3 h-3 text-emerald-400" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                            {copied === "html" ? "Copied!" : "Copy Code"}
                          </button>
                          <button
                            type="button"
                            onClick={downloadLoginHtml}
                            className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-[11px] font-extrabold flex items-center gap-1"
                          >
                            <Download className="w-3 h-3" /> Download login.html
                          </button>
                        </div>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        I-upload ito sa MikroTik Winbox → <strong>Files</strong> → <strong>hotspot/login.html</strong>.
                      </p>
                      <pre className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-mono text-slate-300 overflow-x-auto max-h-56">
                        {setupData.loginHtml}
                      </pre>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* TAB: OVERVIEW & SALES */}
            {activeTab === "overview" && (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                    <p className="text-xs text-slate-400">Total Sales</p>
                    <p className="text-2xl font-extrabold text-emerald-400 mt-1">₱{salesData.totalPhp}</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                    <p className="text-xs text-slate-400">Transactions</p>
                    <p className="text-2xl font-extrabold text-white mt-1">{salesData.count}</p>
                  </div>
                  <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800">
                    <p className="text-xs text-slate-400">Sessions</p>
                    <p className="text-2xl font-extrabold text-white mt-1">
                      {selectedSite?._count?.sessions || 0}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: RATES */}
            {activeTab === "rates" && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
                <form onSubmit={handleCreateRate} className="grid sm:grid-cols-5 gap-3">
                  <input
                    required
                    placeholder="Label (e.g. 1 Hour)"
                    value={rateForm.label}
                    onChange={(e) => setRateForm({ ...rateForm, label: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Price (₱)"
                    value={rateForm.amountPhp}
                    onChange={(e) => setRateForm({ ...rateForm, amountPhp: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  />
                  <input
                    required
                    type="number"
                    placeholder="Minutes"
                    value={rateForm.minutes}
                    onChange={(e) => setRateForm({ ...rateForm, minutes: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  />
                  <input
                    placeholder="Down (e.g. 5M)"
                    value={rateForm.speedLimitDown}
                    onChange={(e) => setRateForm({ ...rateForm, speedLimitDown: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs"
                  >
                    Add Rate
                  </button>
                </form>

                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {(selectedSite?.rates || []).map((r: any) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between"
                    >
                      <div>
                        <p className="text-xs font-bold text-white">{r.label}</p>
                        <p className="text-[11px] text-slate-400">
                          {r.minutes} mins • {r.speedLimitDown}/{r.speedLimitUp}
                        </p>
                      </div>
                      <span className="text-sm font-extrabold text-emerald-400">₱{r.amountPhp}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB: VOUCHERS */}
            {activeTab === "vouchers" && (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
                <form onSubmit={handleGenerateVouchers} className="grid sm:grid-cols-4 gap-3">
                  <select
                    required
                    value={voucherForm.rateId}
                    onChange={(e) => setVoucherForm({ ...voucherForm, rateId: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  >
                    <option value="">Select Rate...</option>
                    {(selectedSite?.rates || []).map((r: any) => (
                      <option key={r.id} value={r.id}>
                        ₱{r.amountPhp} — {r.label}
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    max={200}
                    placeholder="Qty (max 200)"
                    value={voucherForm.count}
                    onChange={(e) => setVoucherForm({ ...voucherForm, count: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  />
                  <input
                    placeholder="Prefix (e.g. SW)"
                    value={voucherForm.prefix}
                    onChange={(e) => setVoucherForm({ ...voucherForm, prefix: e.target.value })}
                    className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs font-mono uppercase"
                  />
                  <button
                    type="submit"
                    disabled={generating}
                    className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs disabled:opacity-50"
                  >
                    {generating ? "Generating..." : "Generate Vouchers"}
                  </button>
                </form>

                {generatedVouchers.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-2">
                    {generatedVouchers.map((v) => (
                      <button
                        key={v.code}
                        type="button"
                        onClick={() => copyText(v.code, v.code)}
                        className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/40 text-center"
                      >
                        <p className="font-mono text-xs font-bold text-emerald-400">{v.code}</p>
                        <p className="text-[10px] text-slate-400">
                          {copied === v.code ? "Copied!" : `${v.minutes} mins`}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* TAB: VENDOS, LICENSES & FIRMWARE */}
            {activeTab === "vendos" && (
              <div className="space-y-5">
                {/* 7-Day Free Trial Banner */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Site Trial & License Status
                    </h2>
                    {isTrialActive ? (
                      <p className="text-xs text-emerald-300">
                        Active ang <strong>7-Day Free Trial</strong> hanggang{" "}
                        <strong>{trialExpiresAt?.toLocaleString()}</strong>.
                      </p>
                    ) : selectedSite?.trialUsed ? (
                      <p className="text-xs text-amber-300">
                        Tapos na ang 7-day free trial sa site na ito. Mag-activate ng Lifetime License sa bawat vendo.
                      </p>
                    ) : (
                      <p className="text-xs text-slate-400">
                        May <strong>1-time 7-Day Free Trial</strong> ang site na ito para ma-test ang lahat ng vendos bago bumili ng license.
                      </p>
                    )}
                  </div>
                  {!selectedSite?.trialUsed && (
                    <button
                      type="button"
                      disabled={startingTrial}
                      onClick={handleStartTrial}
                      className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-extrabold disabled:opacity-50"
                    >
                      {startingTrial ? "Starting..." : "Start 7-Day Free Trial"}
                    </button>
                  )}
                </div>

                {/* Add Vendo & List */}
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-5">
                  <div>
                    <h2 className="text-sm font-extrabold text-white">Hardware Vendos & ESP Firmware</h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Gumawa ng Vendo device para makuha ang <strong>Device Key</strong> at auto-generated{" "}
                      <code className="text-emerald-400">.ino</code> firmware (Coin Slot + TB74 Bill Acceptor).
                    </p>
                  </div>

                  <form onSubmit={handleCreateVendo} className="grid sm:grid-cols-4 gap-3">
                    <input
                      required
                      placeholder="Vendo Name (e.g. Box 1 - Tindahan)"
                      value={vendoForm.name}
                      onChange={(e) => setVendoForm({ ...vendoForm, name: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                    />
                    <input
                      required
                      placeholder="Router ID"
                      value={vendoForm.routerId}
                      onChange={(e) => setVendoForm({ ...vendoForm, routerId: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                    />
                    <select
                      value={vendoForm.type}
                      onChange={(e) => setVendoForm({ ...vendoForm, type: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                    >
                      <option value="MAIN">MAIN (₱300 Lifetime)</option>
                      <option value="SUB">SUB (₱200 Lifetime)</option>
                    </select>
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs"
                    >
                      Add Vendo
                    </button>
                  </form>

                  <div className="space-y-3">
                    {vendos.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        Wala pang naka-register na vendo sa site na ito.
                      </p>
                    ) : (
                      vendos.map((v) => {
                        const isLicensed = v.licenseStatus === "LICENSED" && Boolean(v.licenseKey);
                        return (
                          <div
                            key={v.id}
                            className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <p className="text-xs font-bold text-white flex flex-wrap items-center gap-1.5">
                                  {v.name}
                                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 font-mono">
                                    {v.type}
                                  </span>
                                  {isLicensed ? (
                                    <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-bold">
                                      LICENSED (Lifetime)
                                    </span>
                                  ) : isTrialActive ? (
                                    <span className="text-[10px] px-2 py-0.5 rounded bg-sky-500/20 text-sky-300 border border-sky-500/30 font-bold">
                                      7-DAY TRIAL
                                    </span>
                                  ) : (
                                    <span className="text-[10px] px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                                      UNLICENSED
                                    </span>
                                  )}
                                </p>
                                <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                                  Key: <span className="text-emerald-400">{v.deviceKey}</span>
                                </p>
                                {isLicensed && (
                                  <p className="text-[11px] text-slate-400 font-mono">
                                    License: <span className="text-sky-400">{v.licenseKey}</span>
                                  </p>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => copyText(`key-${v.id}`, v.deviceKey)}
                                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1"
                                >
                                  {copied === `key-${v.id}` ? (
                                    <Check className="w-3 h-3 text-emerald-400" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  {copied === `key-${v.id}` ? "Copied!" : "Copy Key"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadFirmware(v.name, v.deviceKey, "ESP8266")}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-[11px] font-extrabold flex items-center gap-1"
                                >
                                  <Download className="w-3 h-3" /> ESP8266 .ino
                                </button>
                                <button
                                  type="button"
                                  onClick={() => downloadFirmware(v.name, v.deviceKey, "ESP32")}
                                  className="px-2.5 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-600 text-slate-950 text-[11px] font-extrabold flex items-center gap-1"
                                >
                                  <Download className="w-3 h-3" /> ESP32 .ino
                                </button>
                              </div>
                            </div>

                            {/* Activate License Key Input */}
                            {!isLicensed && (
                              <div className="pt-2 border-t border-slate-800/80 flex flex-wrap gap-2">
                                <input
                                  placeholder={`Enter ${v.type} License Key (e.g. SWF-${v.type}-XXXX-XXXX)`}
                                  value={licenseInputs[v.id] || ""}
                                  onChange={(e) =>
                                    setLicenseInputs((prev) => ({
                                      ...prev,
                                      [v.id]: e.target.value,
                                    }))
                                  }
                                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs font-mono uppercase focus:outline-none focus:border-emerald-500"
                                />
                                <button
                                  type="button"
                                  disabled={activatingId === v.id}
                                  onClick={() => handleActivateLicense(v.id)}
                                  className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                                >
                                  <KeyRound className="w-3.5 h-3.5" />
                                  {activatingId === v.id ? "Activating..." : "Activate License"}
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Manual Payment Instructions Box */}
                <div className="bg-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-3">
                  <h3 className="text-sm font-extrabold text-amber-300 flex items-center gap-2">
                    <Mail className="w-4 h-4" /> Paano bumili ng Lifetime License?
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <p className="text-slate-400">MAIN Vendo License</p>
                      <p className="text-lg font-extrabold text-emerald-400">₱300 <span className="text-[11px] font-normal text-slate-400">one-time / lifetime</span></p>
                    </div>
                    <div className="p-3 rounded-xl bg-slate-950 border border-slate-800">
                      <p className="text-slate-400">SUB Vendo License</p>
                      <p className="text-lg font-extrabold text-sky-400">₱200 <span className="text-[11px] font-normal text-slate-400">one-time / lifetime</span></p>
                    </div>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Ipadala ang iyong <strong>proof of payment (screenshot/receipt) ng GCASH 0968 385 9759</strong> sa{" "}
                    <a
                      href="mailto:billing@swifftnet.site"
                      className="text-emerald-400 font-bold underline"
                    >
                      billing@swifftnet.site
                    </a>{" "}
                    kasama ang mga sumusunod na detalye:
                  </p>
                  <ol className="list-decimal list-inside text-xs text-slate-300 space-y-1">
                    <li>
                      <strong>Purpose:</strong> PisoWiFi Lifetime License (<code>MAIN</code> o <code>SUB</code>) at kung ilang pcs
                    </li>
                    <li>
                      <strong>Registered Account Email:</strong> email na ginamit sa pag-login sa <code>/wifi/admin</code>
                    </li>
                    <li>
                      <strong>Site Name & Site ID:</strong>{" "}
                      <span className="font-mono text-emerald-400">
                        {selectedSite?.name} ({selectedSiteId})
                      </span>
                    </li>
                    <li>
                      <strong>Vendo Name & Type</strong> (kung para sa existing vendo)
                    </li>
                    <li>
                      <strong>Payment Reference Number & Sender Name</strong>
                    </li>
                  </ol>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}