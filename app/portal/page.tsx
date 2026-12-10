"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Navbar from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { Search, Upload, CheckCircle2, AlertTriangle, Wrench, Send, Zap, Printer } from "lucide-react";

function PortalContent() {
  const searchParams = useSearchParams();
  const [acctInput, setAcctInput] = useState(searchParams.get("acct") || "");
  const [sub, setSub] = useState<any>(null);
  const [error, setError] = useState("");
  const [selectedInvoiceId, setSelectedInvoiceId] = useState("");
  const [refNo, setRefNo] = useState("");
  const [proofBase64, setProofBase64] = useState("");
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketDesc, setTicketDesc] = useState("");
  const [toast, setToast] = useState("");
  const [payingOnline, setPayingOnline] = useState<string | null>(null);

  const lookupAccount = async (acct: string) => {
    if (!acct) return;
    setError("");
    const data = await apiFetch(`/api/portal/${encodeURIComponent(acct.trim())}`);
    if (data.error) {
      setError(data.error);
      setSub(null);
    } else {
      setSub(data);
      const unpaid = data.invoices?.find((i: any) => i.status !== "PAID");
      if (unpaid) setSelectedInvoiceId(unpaid.id);
    }
  };

  useEffect(() => {
    const initial = searchParams.get("acct");
    if (initial) lookupAccount(initial);
  }, [searchParams]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setProofBase64(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleInstantPayMongo = async (invoiceId: string) => {
    setPayingOnline(invoiceId);
    const res = await apiFetch("/api/portal/paymongo-checkout", {
      method: "POST",
      body: JSON.stringify({ invoiceId }),
    });
    setPayingOnline(null);
    if (res.checkoutUrl) {
      window.location.href = res.checkoutUrl;
    } else {
      alert(res.error || "Instant online payment is not enabled for this branch. Use manual GCash proof upload below.");
    }
  };

  const handlePaymentSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = sub.invoices.find((i: any) => i.id === selectedInvoiceId);
    if (!inv) return;

    const res = await apiFetch("/api/payments", {
      method: "POST",
      body: JSON.stringify({
        invoiceId: inv.id,
        amount: inv.amount,
        method: "GCASH",
        referenceNo: refNo,
        proofImageUrl: proofBase64,
      }),
    });

    if (!res.error) {
      setToast("Payment proof submitted! Your branch admin has been notified via Telegram.");
      setRefNo("");
      setProofBase64("");
      lookupAccount(sub.accountNumber);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/api/tickets", {
      method: "POST",
      body: JSON.stringify({
        subscriberId: sub.id,
        subject: ticketSubject,
        description: ticketDesc,
      }),
    });
    if (!res.error) {
      setToast("Support ticket created! Our technical team will check your line.");
      setTicketSubject("");
      setTicketDesc("");
      lookupAccount(sub.accountNumber);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="max-w-4xl mx-auto px-4 py-10 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <h1 className="text-xl font-bold text-white mb-2">Subscriber Self-Service Portal</h1>
          <p className="text-xs text-slate-400 mb-4">
            Enter your Account Number to view bills, pay online via GCash/QRPh, or submit repair tickets.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              lookupAccount(acctInput);
            }}
            className="flex gap-2"
          >
            <input
              required
              placeholder="Enter Account Number (e.g. RMS-0001)"
              value={acctInput}
              onChange={(e) => setAcctInput(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
            />
            <button type="submit" className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm flex items-center gap-2">
              <Search className="w-4 h-4" /> Lookup
            </button>
          </form>
          {error && <p className="text-rose-400 text-xs mt-3">{error}</p>}
        </div>

        {toast && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 shrink-0" /> {toast}
          </div>
        )}

        {sub && (
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
              <div>
                <p className="text-xs text-slate-400">
                  {sub.tenant?.companyName} • Account #{sub.accountNumber} • {sub.branch?.name}
                </p>
                <h2 className="text-2xl font-bold text-white">{sub.fullName}</h2>
                <p className="text-sm text-slate-300">
                  Plan: <span className="text-emerald-400 font-semibold">{sub.plan?.name}</span> (₱{sub.plan?.price}/mo)
                </p>
              </div>
              <div className="text-right">
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${sub.status === "ACTIVE" ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"}`}>
                  {sub.status}
                </span>
                <p className="text-xs text-slate-400 mt-2">
                  Branch GCash: <strong className="text-white">{sub.branch?.gcashNumber || "Contact Branch"}</strong>
                </p>
              </div>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
              <h3 className="font-bold text-white text-sm">Statements of Account & Invoices</h3>
              {sub.invoices?.length === 0 ? (
                <p className="text-xs text-slate-400">No invoices generated yet.</p>
              ) : (
                <div className="space-y-2">
                  {sub.invoices.map((inv: any) => (
                    <div key={inv.id} className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-wrap justify-between items-center gap-3 text-sm">
                      <div>
                        <p className="font-semibold text-white">{inv.description}</p>
                        <p className="text-xs text-slate-400">
                          {inv.invoiceNumber} • Due: {new Date(inv.dueDate).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white">₱{inv.amount}</span>
                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${inv.status === "PAID" ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400"}`}>
                          {inv.status}
                        </span>
                        {inv.status !== "PAID" && (
                          <button
                            onClick={() => handleInstantPayMongo(inv.id)}
                            disabled={payingOnline === inv.id}
                            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1"
                          >
                            <Zap className="w-3 h-3" />
                            {payingOnline === inv.id ? "Redirecting..." : "Pay Online (GCash/QRPh)"}
                          </button>
                        )}
                        <Link
                          href={`/receipt/${inv.id}`}
                          target="_blank"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                          title="View / Print SOA"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
              <form onSubmit={handlePaymentSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Upload className="w-4 h-4 text-emerald-400" /> Upload Manual GCash / Maya Proof
                </h3>
                <select required value={selectedInvoiceId} onChange={(e) => setSelectedInvoiceId(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm">
                  <option value="">Select Unpaid Bill</option>
                  {sub.invoices?.filter((i: any) => i.status !== "PAID").map((i: any) => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNumber} — ₱{i.amount}
                    </option>
                  ))}
                </select>
                <input required placeholder="GCash / Maya Reference Number" value={refNo} onChange={(e) => setRefNo(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm" />
                <input type="file" accept="image/*" onChange={handleFileChange} className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm">
                  Submit Payment Proof
                </button>
              </form>

              <form onSubmit={handleTicketSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-amber-400" /> Report Internet Issue / Repair Ticket
                </h3>
                <select required value={ticketSubject} onChange={(e) => setTicketSubject(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm">
                  <option value="">Select Issue Type</option>
                  <option value="LOS / Red Blinking Modem">LOS / Red Blinking Modem</option>
                  <option value="Slow Connection / High Ping">Slow Connection / High Ping</option>
                  <option value="Relocation / Rewiring Request">Relocation / Rewiring Request</option>
                </select>
                <textarea required rows={3} placeholder="Describe the issue..." value={ticketDesc} onChange={(e) => setTicketDesc(e.target.value)} className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm" />
                <button type="submit" className="w-full py-2.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-sm flex items-center justify-center gap-2">
                  <Send className="w-4 h-4" /> Submit Ticket
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default function ClientPortalPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-slate-400 p-10 text-center">Loading portal...</div>}>
      <PortalContent />
    </Suspense>
  );
}