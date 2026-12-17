"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { Printer } from "lucide-react";

function ReceiptContent() {
  const params = useParams();
  const [record, setRecord] = useState<any>(null);

  useEffect(() => {
    if (params?.id) {
      apiFetch(`/api/invoices/${params.id}/receipt`).then((d) => {
        if (!d.error) setRecord(d);
      });
    }
  }, [params]);

  if (!record) {
    return <div className="p-10 text-center text-slate-500">Loading Statement / Receipt...</div>;
  }

  const { invoice, config } = record;
  const sub = invoice.subscriber;
  const approvedPayment = invoice.payments?.find((p: any) => p.status === "APPROVED") || invoice.payments?.[0];

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900 py-8 px-4">
      <div className="max-w-xl mx-auto mb-4 flex justify-end print:hidden">
        <button
          onClick={() => window.print()}
          className="px-4 py-2 rounded-lg bg-slate-900 text-white text-sm font-semibold flex items-center gap-2 hover:bg-slate-800"
        >
          <Printer className="w-4 h-4" /> Print / Save as PDF
        </button>
      </div>

      <div className="max-w-xl mx-auto bg-white border border-slate-300 rounded-xl p-8 shadow-sm space-y-6 print:border-0 print:shadow-none print:p-4">
        <div className="flex justify-between items-start gap-4 border-b border-slate-200 pb-4">
          <div className="flex items-start gap-3">
            {config?.logoUrl && (
              <img
                src={config.logoUrl}
                alt={config?.brandName || "ISP Logo"}
                className="h-14 w-auto max-w-[120px] object-contain rounded"
              />
            )}
            <div>
              <h1 className="text-xl font-extrabold tracking-tight uppercase">
                {config?.brandName || "RMS BILLING"}
              </h1>
              <p className="text-xs text-slate-500">
                {sub.branch?.name} {config?.address ? `• ${config.address}` : ""}
              </p>
              {config?.supportPhone && (
                <p className="text-xs text-slate-500">Support: {config.supportPhone}</p>
              )}
            </div>
          </div>

          <div className="text-right shrink-0">
            <span
              className={`px-3 py-1 rounded-full text-xs font-bold ${
                invoice.status === "PAID" ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"
              }`}
            >
              {invoice.status === "PAID" ? "OFFICIAL RECEIPT" : "STATEMENT OF ACCOUNT"}
            </span>
            <p className="text-xs font-mono text-slate-500 mt-2">{invoice.invoiceNumber}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4 text-xs">
          <div>
            <p className="text-slate-400 uppercase font-semibold">Billed To</p>
            <p className="font-bold text-sm mt-0.5">{sub.fullName}</p>
            <p className="text-slate-600">Account No: {sub.accountNumber}</p>
            <p className="text-slate-600">{sub.address}</p>
          </div>
          <div className="text-right">
            <p className="text-slate-400 uppercase font-semibold">Billing Details</p>
            <p className="mt-0.5">
              Plan: <strong>{sub.plan?.name}</strong>
            </p>
            <p>
              Due Date: <strong>{new Date(invoice.dueDate).toLocaleDateString()}</strong>
            </p>
            <p>
              GCash: <strong>{sub.branch?.gcashNumber || "N/A"}</strong>
            </p>
          </div>
        </div>

        <table className="w-full text-left text-xs border-t border-b border-slate-200">
          <thead>
            <tr className="text-slate-500 border-b border-slate-200">
              <th className="py-2.5">Description</th>
              <th className="py-2.5 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="py-3 font-medium">{invoice.description}</td>
              <td className="py-3 text-right font-bold">₱{Number(invoice.amount).toFixed(2)}</td>
            </tr>
          </tbody>
        </table>

        {invoice.status === "PAID" && approvedPayment && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3 text-xs flex justify-between items-center">
            <div>
              <p className="font-bold text-emerald-800">Payment Verified ({approvedPayment.method})</p>
              <p className="text-emerald-700 font-mono">
                Ref: {approvedPayment.referenceNo || "N/A"}
              </p>
            </div>
            <div className="text-right text-emerald-700">
              <p className="font-semibold">Date Paid</p>
              <p>{new Date(approvedPayment.paidAt || approvedPayment.createdAt || Date.now()).toLocaleDateString()}</p>
            </div>
          </div>
        )}

        <div className="flex justify-between items-center text-base font-extrabold">
          <span>Total Amount</span>
          <span>₱{Number(invoice.amount).toFixed(2)}</span>
        </div>

        <p className="text-[11px] text-center text-slate-400 pt-4 border-t border-slate-100">
          Thank you for your continued patronage. Generated by {config?.brandName || "RMS BILLING"}.
        </p>
      </div>
    </div>
  );
}

export default function ReceiptPage() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-slate-500">Loading Statement / Receipt...</div>}>
      <ReceiptContent />
    </Suspense>
  );
}