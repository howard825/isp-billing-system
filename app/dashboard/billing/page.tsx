"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Search, Eye } from "lucide-react";

export default function BillingPage() {
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [invoices, setInvoices] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);

  const [monthLabel, setMonthLabel] = useState("December 2026");
  const [otc, setOtc] = useState({ subscriberId: "", amount: "", description: "Installation Fee", dueDate: "" });
  const [exp, setExp] = useState({ branchId: "", title: "", amount: "", category: "Bandwidth" });
  const [searchQuery, setSearchQuery] = useState("");

  const loadAll = async () => {
    const [subs, br, inv, pay, ex] = await Promise.all([
      apiFetch("/api/subscribers"),
      apiFetch("/api/branches"),
      apiFetch("/api/invoices"),
      apiFetch("/api/payments"),
      apiFetch("/api/expenses"),
    ]);
    if (Array.isArray(subs)) setSubscribers(subs);
    if (Array.isArray(br)) setBranches(br);
    if (Array.isArray(inv)) setInvoices(inv);
    if (Array.isArray(pay)) setPayments(pay);
    if (Array.isArray(ex)) setExpenses(ex);
  };

  useEffect(() => {
    loadAll();
  }, []);

  const generateBills = async () => {
    const res = await apiFetch("/api/invoices/generate-monthly", {
      method: "POST",
      body: JSON.stringify({ monthLabel }),
    });
    alert(res.message || res.error);
    loadAll();
  };

  const addOtc = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/invoices/one-time", { method: "POST", body: JSON.stringify(otc) });
    setOtc({ subscriberId: "", amount: "", description: "Installation Fee", dueDate: "" });
    loadAll();
  };

  const handleProof = async (id: string, action: "approve" | "reject") => {
    await apiFetch(`/api/payments/${id}/${action}`, {
      method: "POST",
      body: JSON.stringify({ recordedBy: "Admin" }),
    });
    loadAll();
  };

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch("/api/expenses", { method: "POST", body: JSON.stringify(exp) });
    setExp({ branchId: "", title: "", amount: "", category: "Bandwidth" });
    loadAll();
  };

  const filteredInvoices = invoices.filter((inv: any) => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      String(inv.invoiceNumber || "").toLowerCase().includes(q) ||
      String(inv.subscriber?.fullName || "").toLowerCase().includes(q) ||
      String(inv.subscriber?.accountNumber || "").toLowerCase().includes(q) ||
      String(inv.status || "").toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-white text-sm">Batch Monthly Billing</h3>
          <input
            value={monthLabel}
            onChange={(e) => setMonthLabel(e.target.value)}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <button
            onClick={generateBills}
            className="w-full py-2.5 rounded-xl bg-emerald-500 text-slate-950 font-bold text-sm"
          >
            Generate Bills for All Active Clients
          </button>
        </div>

        <form onSubmit={addOtc} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-white text-sm">One-Time Charge</h3>
          <select
            required
            value={otc.subscriberId}
            onChange={(e) => setOtc({ ...otc, subscriberId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Select Subscriber</option>
            {subscribers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.accountNumber} - {s.fullName}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Description"
            value={otc.description}
            onChange={(e) => setOtc({ ...otc, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <div className="grid grid-cols-2 gap-2">
            <input
              required
              type="number"
              placeholder="Amount (₱)"
              value={otc.amount}
              onChange={(e) => setOtc({ ...otc, amount: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
            <input
              required
              type="date"
              value={otc.dueDate}
              onChange={(e) => setOtc({ ...otc, dueDate: e.target.value })}
              className="px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 text-white font-semibold text-sm">
            + Add Charge
          </button>
        </form>

        <form onSubmit={addExpense} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-white text-sm">Record Branch Expense</h3>
          <select
            required
            value={exp.branchId}
            onChange={(e) => setExp({ ...exp, branchId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          >
            <option value="">Select Branch</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
          <input
            required
            placeholder="Expense Item"
            value={exp.title}
            onChange={(e) => setExp({ ...exp, title: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <input
            required
            type="number"
            placeholder="Amount (₱)"
            value={exp.amount}
            onChange={(e) => setExp({ ...exp, amount: e.target.value })}
            className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-sm"
          />
          <button type="submit" className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold">
            + Save Expense
          </button>
        </form>
      </div>

      <div className="lg:col-span-2 space-y-6">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h3 className="font-bold text-white text-sm">Payment Proof Verification Queue</h3>
          {payments.map((p) => (
            <div
              key={p.id}
              className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div>
                <p className="font-semibold text-sm text-white">
                  {p.invoice?.subscriber?.fullName} — ₱{p.amount} ({p.method})
                </p>
                <p className="text-xs text-slate-400">
                  Ref: {p.referenceNo || "N/A"} • {p.invoice?.invoiceNumber}
                </p>
                {p.proofImageUrl && (
                  <a href={p.proofImageUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-400 underline">
                    View Receipt Image
                  </a>
                )}
              </div>
              <div className="flex gap-2">
                {p.status === "PENDING" ? (
                  <>
                    <button
                      onClick={() => handleProof(p.id, "approve")}
                      className="px-3 py-1.5 rounded-lg bg-emerald-500 text-slate-950 text-xs font-bold"
                    >
                      Approve & Reconnect
                    </button>
                    <button
                      onClick={() => handleProof(p.id, "reject")}
                      className="px-3 py-1.5 rounded-lg bg-rose-500/20 text-rose-400 text-xs font-bold"
                    >
                      Decline
                    </button>
                  </>
                ) : (
                  <span className="text-xs font-bold px-2.5 py-1 rounded bg-slate-800 text-slate-300">{p.status}</span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <h3 className="font-bold text-white text-sm">Invoices & Expenses Summary</h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search invoice, client, or status..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 uppercase border-b border-slate-800">
                <tr>
                  <th className="py-2">Invoice</th>
                  <th className="py-2">Client</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Status</th>
                  <th className="py-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2 font-mono">{inv.invoiceNumber}</td>
                    <td className="py-2">{inv.subscriber?.fullName}</td>
                    <td className="py-2 font-bold">₱{inv.amount}</td>
                    <td className="py-2">{inv.status}</td>
                    <td className="py-2 text-right">
                      <a
                        href={`/receipt/${inv.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-300 text-[11px] font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> View SI
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {expenses.length > 0 && (
            <div className="mt-4 pt-4 border-t border-slate-800 space-y-1.5">
              <p className="text-xs font-bold text-slate-400">Recent Expenses:</p>
              {expenses.map((e) => (
                <div key={e.id} className="flex justify-between text-xs text-rose-300">
                  <span>
                    {e.title} ({e.branch?.name})
                  </span>
                  <span>-₱{e.amount}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}