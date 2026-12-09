"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { Search, Upload, LifeBuoy, Receipt } from "lucide-react";

function PortalContent() {
  const searchParams = useSearchParams();
  const [accountNo, setAccountNo] = useState(searchParams.get("acct") || "");
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [payForm, setPayForm] = useState({
    invoiceId: "",
    amount: "",
    method: "GCash",
    referenceNo: "",
    proofImageUrl: "",
  });
  const [ticketForm, setTicketForm] = useState({ subject: "", description: "" });
  const [notice, setNotice] = useState("");

  const fetchAccount = async (acct: string) => {
    if (!acct.trim()) return;
    setLoading(true);
    setError("");
    setNotice("");
    const res = await apiFetch(`/api/portal/${encodeURIComponent(acct.trim())}`);
    setLoading(false);
    if (res.error) {
      setError(res.error);
      setData(null);
    } else {
      setData(res);
      const unpaid = res.invoices?.find((i: any) => i.status !== "PAID");
      if (unpaid) {
        setPayForm((p) => ({ ...p, invoiceId: unpaid.id, amount: String(unpaid.amount) }));
      }
    }
  };

  useEffect(() => {
    const initial = searchParams.get("acct");
    if (initial) fetchAccount(initial);
  }, [searchParams]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => setPayForm((p) => ({ ...p, proofImageUrl: reader.result as string }));
    reader.readAsDataURL(file);
  };

  const handlePaySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/api/payments", {
      method: "POST",
      body: JSON.stringify({
        ...payForm,
        amount: Number(payForm.amount),
        status: "PENDING",
      }),
    });
    if (!res.error) {
      setNotice("Payment proof uploaded! Hintayin ang verification ng branch admin.");
      fetchAccount(accountNo);
    }
  };

  const handleTicketSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch("/api/tickets", {
      method: "POST",
      body: JSON.stringify({ subscriberId: data.id, ...ticketForm }),
    });
    if (!res.error) {
      setNotice("Support ticket submitted! Magre-respond ang technician namin sa lalong madaling panahon.");
      setTicketForm({ subject: "", description: "" });
      fetchAccount(accountNo);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
        <h1 className="text-2xl font-bold text-white">Subscriber Self-Service Portal</h1>
        <p className="text-slate-400 text-sm mt-1 mb-5">
          Check your monthly bills, upload GCash/Maya payment receipts, or submit a repair ticket.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchAccount(accountNo);
          }}
          className="flex gap-2"
        >
          <input
            required
            placeholder="Enter Account Number (e.g. MCFG-0001)"
            value={accountNo}
            onChange={(e) => setAccountNo(e.target.value)}
            className="flex-1 px-4 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
          />
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm flex items-center gap-1.5"
          >
            <Search className="w-4 h-4" /> {loading ? "Loading..." : "Lookup"}
          </button>
        </form>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="mt-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">
            {notice}
          </div>
        )}
      </div>

      {data && (
        <div className="grid md:grid-cols-2 gap-6">
          {/* Account & SOA */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white">{data.fullName}</h2>
                <p className="text-xs text-slate-400">
                  {data.accountNumber} • {data.plan?.name} (₱{data.plan?.price}/mo)
                </p>
                <p className="text-xs text-emerald-400 mt-1">
                  Branch GCash: {data.branch?.gcashNumber || "Ask Branch Admin"}
                </p>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                  data.status === "ACTIVE"
                    ? "bg-emerald-500/20 text-emerald-400"
                    : "bg-rose-500/20 text-rose-400"
                }`}
              >
                {data.status}
              </span>
            </div>

            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Receipt className="w-4 h-4 text-emerald-400" /> Statement of Account
            </h3>
            <div className="space-y-2">
              {data.invoices?.map((inv: any) => (
                <div
                  key={inv.id}
                  className="p-3 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-center text-sm"
                >
                  <div>
                    <p className="font-medium text-white">{inv.description}</p>
                    <p className="text-xs text-slate-400">
                      Due: {new Date(inv.dueDate).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">₱{inv.amount}</p>
                    <span
                      className={`text-[11px] font-semibold ${
                        inv.status === "PAID" ? "text-emerald-400" : "text-amber-400"
                      }`}
                    >
                      {inv.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Upload Payment & Support Ticket */}
          <div className="space-y-6">
            <form
              onSubmit={handlePaySubmit}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3"
            >
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <Upload className="w-4 h-4 text-emerald-400" /> Submit Payment Proof
              </h3>
              <select
                required
                value={payForm.invoiceId}
                onChange={(e) => setPayForm({ ...payForm, invoiceId: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
              >
                <option value="">Select Invoice to Pay</option>
                {data.invoices
                  ?.filter((i: any) => i.status !== "PAID")
                  .map((i: any) => (
                    <option key={i.id} value={i.id}>
                      {i.invoiceNumber} — ₱{i.amount}
                    </option>
                  ))}
              </select>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={payForm.method}
                  onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                >
                  <option value="GCash">GCash</option>
                  <option value="Maya">Maya</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                </select>
                <input
                  required
                  placeholder="Reference No."
                  value={payForm.referenceNo}
                  onChange={(e) => setPayForm({ ...payForm, referenceNo: e.target.value })}
                  className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
                />
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-800 file:text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
              >
                Submit Payment Receipt
              </button>
            </form>

            <form
              onSubmit={handleTicketSubmit}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3"
            >
              <h3 className="font-bold text-white text-sm flex items-center gap-2">
                <LifeBuoy className="w-4 h-4 text-blue-400" /> Report Issue / Support Ticket
              </h3>
              <input
                required
                placeholder="Issue Subject (e.g. Red LOS / Slow Speed)"
                value={ticketForm.subject}
                onChange={(e) => setTicketForm({ ...ticketForm, subject: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
              />
              <textarea
                required
                rows={2}
                placeholder="Describe your concern..."
                value={ticketForm.description}
                onChange={(e) => setTicketForm({ ...ticketForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2 rounded-xl bg-blue-600 text-white font-semibold text-sm"
              >
                Submit Ticket
              </button>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

export default function PortalPage() {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <Suspense fallback={<div className="p-10 text-center">Loading portal...</div>}>
        <PortalContent />
      </Suspense>
    </div>
  );
}