"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { AlertTriangle, BellRing, CheckCircle2, CreditCard, WifiOff } from "lucide-react";

function CaptiveNoticeContent() {
  const searchParams = useSearchParams();
  const [acct, setAcct] = useState(searchParams.get("acct") || "");
  const [info, setInfo] = useState<any>(null);
  const [dismissing, setDismissing] = useState(false);
  const [doneMsg, setDoneMsg] = useState("");

  useEffect(() => {
    const queryAcct = searchParams.get("acct");
    const queryType = searchParams.get("type");
    apiFetch(`/api/public/notice-info?acct=${encodeURIComponent(queryAcct || "")}&type=${encodeURIComponent(queryType || "")}`)
      .then(setInfo)
      .catch(() => {});
  }, [searchParams]);

  const handleDismissReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acct.trim()) return;
    setDismissing(true);
    const res = await apiFetch("/api/portal/dismiss-reminder", {
      method: "POST",
      body: JSON.stringify({ accountNumber: acct.trim() }),
    });
    setDismissing(false);
    setDoneMsg(res.message || res.error || "Done");
  };

  const isOutage = info?.popupType === "OUTAGE" || searchParams.get("type") === "OUTAGE";

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-amber-500/40 rounded-2xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className={`w-11 h-11 rounded-xl flex items-center justify-center border ${isOutage ? "bg-rose-500/15 border-rose-500/30 text-rose-400" : "bg-amber-500/15 border-amber-500/30 text-amber-400"}`}>
            {isOutage ? <WifiOff className="w-6 h-6" /> : <BellRing className="w-6 h-6" />}
          </div>
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-amber-400">
              {info?.companyName || "ISP Network & Billing Advisory"}
            </span>
            <h1 className="text-lg font-extrabold text-white">
              {info?.popupTitle || "Paalala sa Iyong Internet Connection"}
            </h1>
          </div>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2.5 leading-relaxed">
          {info?.popupMessage ? (
            <p className="text-slate-200">{info.popupMessage}</p>
          ) : (
            <>
              <p className="flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Due Date Reminder:</strong> Malapit na ang iyong monthly due date. Magbayad nang maaga upang maiwasan ang automatic disconnection.
                </span>
              </p>
              <p className="text-slate-400 pl-6">
                Kung naka-<strong>Overdue / Cut-off</strong> na ang iyong linya, pindutin ang <strong>Pay Now</strong> sa ibaba upang magbayad via GCash/QRPh at ma-reconnect agad.
              </p>
            </>
          )}
        </div>

        {!isOutage && (
          <Link
            href={acct ? `/portal?acct=${encodeURIComponent(acct)}` : "/portal"}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
          >
            <CreditCard className="w-4 h-4" /> Pay Now / View Bill
          </Link>
        )}

        <form onSubmit={handleDismissReminder} className="pt-3 border-t border-slate-800 space-y-2.5">
          <p className="text-[11px] text-slate-400">
            Ilagay ang iyong Account Number upang isara ang paalala at ituloy ang pag-browse:
          </p>
          <div className="flex gap-2">
            <input
              required
              placeholder="Account No. (e.g. RMS-0001)"
              value={acct}
              onChange={(e) => setAcct(e.target.value)}
              className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs"
            />
            <button
              disabled={dismissing}
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold shrink-0"
            >
              {dismissing ? "..." : "Continue Browsing"}
            </button>
          </div>
          {doneMsg && (
            <p className="text-emerald-400 text-xs flex items-center gap-1.5 pt-1">
              <CheckCircle2 className="w-4 h-4 shrink-0" /> {doneMsg}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}

export default function CaptiveNoticePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">Loading notice...</div>}>
      <CaptiveNoticeContent />
    </Suspense>
  );
}