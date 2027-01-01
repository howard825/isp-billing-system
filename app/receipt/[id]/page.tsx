"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Printer, ArrowLeft } from "lucide-react";

function ReceiptContent() {
  const params = useParams();
  const id = String(params?.id || "");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    apiFetch(`/api/invoices/${id}/receipt`)
      .then((res) => {
        if (res?.error) setError(res.error);
        else setData(res);
      })
      .catch(() => setError("Hindi ma-load ang billing statement."))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
        Loading Statement of Account...
      </div>
    );
  }

  if (error || !data?.invoice) {
    return (
      <div className="min-h-screen bg-slate-950 text-rose-400 flex items-center justify-center text-sm">
        {error || "Invoice not found."}
      </div>
    );
  }

  const { invoice, config } = data;
  const sub = invoice.subscriber || {};
  const plan = sub.plan || {};
  const branch = sub.branch || {};
  const customDomain = sub.tenant?.customDomain?.trim();
  const portalUrl = customDomain
    ? `https://${customDomain.replace(/^https?:\/\//, "").replace(/\/+$/, "")}/portal`
    : "https://swifftnet.site/portal";
  const payments = Array.isArray(invoice.payments) ? invoice.payments : [];
  const totalPaid = payments.reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
  const amountDue = Math.max(0, Number(invoice.amount || 0) - totalPaid);
  const isPaid = invoice.status === "PAID" || amountDue === 0;

  const formatMoney = (val: number) =>
    `₱${Number(val || 0).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

  const formatDate = (d: string) =>
    d ? new Date(d).toLocaleDateString("en-PH", { year: "numeric", month: "short", day: "numeric" }) : "—";

  return (
    <div className="min-h-screen bg-slate-900 py-8 px-4 print:bg-white print:p-0">
      {/* Top Action Bar (Hidden on Print) */}
      <div className="max-w-3xl mx-auto mb-4 flex items-center justify-between print:hidden">
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <button
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs"
        >
          <Printer className="w-4 h-4" /> Print / Save PDF
        </button>
      </div>

      {/* PLDT-Style Statement Sheet */}
      <div className="max-w-3xl mx-auto bg-white text-slate-900 rounded-xl shadow-2xl overflow-hidden border border-slate-200 print:shadow-none print:rounded-none print:border-0">
        {/* Top Accent Strip */}
        <div className="h-2 bg-emerald-600 w-full" />

        <div className="p-6 sm:p-8 space-y-6">
          {/* Header: Logo + Company Info | Statement Title */}
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-5">
            <div className="flex items-start gap-3">
              {config?.logoUrl && (
                <img
                  src={config.logoUrl}
                  alt={config?.brandName || "ISP Logo"}
                  className="h-12 w-auto object-contain rounded"
                />
              )}
              <div>
                <h1 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {config?.brandName || "RMS BILLING"}
                </h1>
                {config?.address && (
                  <p className="text-xs text-slate-500 mt-0.5">{config.address}</p>
                )}
                {config?.supportPhone && (
                  <p className="text-xs text-slate-500">Support / GCash: {config.supportPhone}</p>
                )}
              </div>
            </div>

            <div className="sm:text-right">
              <p className="text-[11px] font-bold uppercase tracking-widest text-emerald-700">
                Statement of Account
              </p>
              <p className="font-mono text-sm font-bold text-slate-900 mt-0.5">
                {invoice.invoiceNumber}
              </p>
              <span
                className={`inline-block mt-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                  isPaid
                    ? "bg-emerald-100 text-emerald-800"
                    : invoice.status === "OVERDUE"
                    ? "bg-rose-100 text-rose-800"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                {isPaid ? "PAID" : invoice.status}
              </span>
            </div>
          </div>

          {/* Account Details + PLDT-Style Highlight Summary Box */}
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5 text-xs">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                Account Information
              </p>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Account No.:</span>
                <span className="font-mono font-bold text-slate-900">{sub.accountNumber || "—"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Account Name:</span>
                <span className="font-bold text-slate-900 text-right">{sub.fullName || "—"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Plan:</span>
                <span className="font-semibold text-slate-800 text-right">{plan.name || "—"}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Service Address:</span>
                <span className="text-slate-700 text-right">{sub.address || "—"}</span>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-emerald-50 border-2 border-emerald-600 flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                    {isPaid ? "Balance Due" : "Total Amount Due"}
                  </p>
                  <p className="text-3xl font-black text-emerald-950 mt-0.5">
                    {formatMoney(amountDue)}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                    Due Date
                  </p>
                  <p className="text-sm font-bold text-rose-700 mt-0.5">
                    {formatDate(invoice.dueDate)}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-emerald-900 mt-3">
                Statement Date: <strong>{formatDate(invoice.createdAt)}</strong>
              </p>
            </div>
          </div>

          {/* Mini 3-Column Bill Summary (PLDT Style) */}
          <div className="grid grid-cols-3 border border-slate-200 rounded-lg divide-x divide-slate-200 text-center bg-slate-50/70">
            <div className="p-3">
              <p className="text-[10px] uppercase font-bold text-slate-500">Total Charges</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{formatMoney(invoice.amount)}</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] uppercase font-bold text-slate-500">Payments Received</p>
              <p className="text-sm font-bold text-emerald-700 mt-0.5">-{formatMoney(totalPaid)}</p>
            </div>
            <div className="p-3">
              <p className="text-[10px] uppercase font-bold text-slate-500">Remaining Balance</p>
              <p className="text-sm font-bold text-slate-900 mt-0.5">{formatMoney(amountDue)}</p>
            </div>
          </div>

          {/* Itemized Charges Table */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
              Current Charges Breakdown
            </p>
            <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
              <thead className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3 text-left">Description</th>
                  <th className="py-2.5 px-3 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                <tr>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-900">{invoice.description}</p>
                    <p className="text-[11px] text-slate-500">
                      {branch?.name ? `${branch.name} Branch • ` : ""}
                      {plan?.name || "Internet Service"}
                    </p>
                  </td>
                  <td className="py-3 px-3 text-right font-semibold text-slate-900">
                    {formatMoney(invoice.amount)}
                  </td>
                </tr>
              </tbody>
              <tfoot className="bg-slate-50 border-t border-slate-200">
                <tr>
                  <td className="py-2.5 px-3 font-bold text-slate-900 text-right uppercase text-[11px]">
                    Total Amount Due
                  </td>
                  <td className="py-2.5 px-3 font-black text-slate-900 text-right text-sm">
                    {formatMoney(amountDue)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Approved Payments Section (if any) */}
          {payments.length > 0 && (
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 mb-2">
                Payment History
              </p>
              <table className="w-full text-xs border border-slate-200 rounded-lg overflow-hidden">
                <thead className="bg-slate-100 text-slate-600 uppercase text-[10px]">
                  <tr>
                    <th className="py-2 px-3 text-left">Date</th>
                    <th className="py-2 px-3 text-left">Method</th>
                    <th className="py-2 px-3 text-left">Reference No.</th>
                    <th className="py-2 px-3 text-right">Amount Paid</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {payments.map((p: any) => (
                    <tr key={p.id}>
                      <td className="py-2 px-3 text-slate-700">{formatDate(p.paidAt)}</td>
                      <td className="py-2 px-3 font-medium text-slate-800">{p.method}</td>
                      <td className="py-2 px-3 font-mono text-slate-600">{p.referenceNo || "—"}</td>
                      <td className="py-2 px-3 text-right font-bold text-emerald-700">
                        {formatMoney(p.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Payment Instructions Footer */}
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
            <p className="font-bold text-slate-800">How to Pay</p>
            <p>
              Send your payment via <strong>GCash</strong> to{" "}
              <strong className="text-slate-900">{config?.supportPhone || branch?.gcashNumber || "your branch GCash number"}</strong>, then upload your proof of payment at{" "}
              <a
                href={portalUrl}
                className="font-bold text-emerald-700 hover:underline"
              >
                {portalUrl}
              </a>{" "}
              using your Account No. ({sub.accountNumber}).
            </p>
            <p className="text-[11px] text-slate-500 pt-1">
              Please settle your bill on or before the due date to avoid temporary service interruption.
            </p>
          </div>

          {/* BIR Disclaimer */}
          <div className="pt-4 border-t border-dashed border-slate-300 text-center space-y-1">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              This document is not valid for claiming input tax
            </p>
            <p className="text-[10px] text-slate-400">
              System-generated Statement of Account • Powered by RMS Billing / SwifftNet
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ReceiptPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-300 flex items-center justify-center text-sm">
          Loading Statement of Account...
        </div>
      }
    >
      <ReceiptContent />
    </Suspense>
  );
}