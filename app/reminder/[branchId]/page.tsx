"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Copy, Check, Download, ExternalLink, ShieldCheck } from "lucide-react";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "https://billing-api.swifftnet.site";

function ReminderContent() {
  const params = useParams();
  const branchId = String(params?.branchId || "");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!branchId) return;
    fetch(`${API_URL}/api/public/reminder/${branchId}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => setData(json))
      .finally(() => setLoading(false));
  }, [branchId]);

  const copyNumber = () => {
    if (!data?.gcashNumber) return;
    navigator.clipboard.writeText(data.gcashNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center p-4 text-sm">
        Loading payment details...
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-200 flex items-center justify-center p-4 text-center">
        <div className="max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
          <h1 className="text-lg font-bold text-white">Payment Reminder Page Not Found</h1>
          <p className="text-xs text-slate-400">
            Please contact your internet service provider or check your account in the Client Portal.
          </p>
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
          >
            Open Client Portal <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
        {/* Header / ISP Branding */}
        <div className="text-center space-y-2 border-b border-slate-800 pb-4">
          {data.tenant?.logoUrl && (
            <img
              src={data.tenant.logoUrl}
              alt={data.tenant.companyName}
              className="h-12 mx-auto rounded-lg object-contain"
            />
          )}
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-bold">
            <AlertTriangle className="w-4 h-4" />
            Service Temporarily Disconnected
          </div>
          <h1 className="text-xl font-extrabold text-white">
            {data.tenant?.companyName || "Internet Service Provider"}
          </h1>
          <p className="text-xs text-slate-400">
            Branch: <span className="text-slate-200 font-semibold">{data.name}</span>
          </p>
        </div>

        <p className="text-xs text-slate-300 text-center leading-relaxed">
          Your internet connection is currently paused due to an overdue balance.
          Please scan the GCash QR code below to settle your bill and reconnect.
        </p>

        {/* GCash QR Code */}
        {data.gcashQrUrl ? (
          <div className="bg-white rounded-2xl p-4 flex flex-col items-center gap-3">
            <img
              src={data.gcashQrUrl}
              alt="GCash QR Code"
              className="w-56 h-56 object-contain rounded-lg"
            />
            <a
              href={data.gcashQrUrl}
              download={`gcash-qr-${data.name.replace(/\s+/g, "-").toLowerCase()}.png`}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-emerald-400 text-xs font-bold transition"
            >
              <Download className="w-3.5 h-3.5" /> Save QR Code
            </a>
          </div>
        ) : (
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-center text-xs text-amber-300">
            Wala pang naka-upload na GCash QR code ang branch na ito. Gamitin ang GCash number sa ibaba.
          </div>
        )}

        {/* GCash Number */}
        {data.gcashNumber && (
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-emerald-400 font-bold">
                GCash Number
              </p>
              <p className="text-base font-mono font-extrabold text-white">{data.gcashNumber}</p>
            </div>
            <button
              onClick={copyNumber}
              className="px-3 py-2 rounded-lg bg-slate-900 hover:bg-emerald-500 hover:text-slate-950 text-xs font-bold flex items-center gap-1 transition"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        )}

        {/* Portal CTA */}
        <Link
          href="/portal"
          className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 transition"
        >
          <ShieldCheck className="w-4 h-4" /> I&apos;ve Already Paid — Upload Proof
        </Link>

        <p className="text-[10px] text-slate-500 text-center">
          After paying, upload your GCash receipt in the Client Portal for verification and instant reconnection.
        </p>
      </div>
    </div>
  );
}

export default function OverdueReminderPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center p-4 text-sm">
          Loading payment details...
        </div>
      }
    >
      <ReminderContent />
    </Suspense>
  );
}