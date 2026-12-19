"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Search, CreditCard, CheckCircle2, AlertTriangle, ArrowLeft, ShieldCheck } from "lucide-react";

function ExpressPayContent() {
  const searchParams = useSearchParams();
  const initialAcct = searchParams.get("acct") || "";
  const statusParam = searchParams.get("status") || "";

  const [acctInput, setAcctInput] = useState(initialAcct);
  const [account, setAccount] = useState<any>(null);
  const [payAmount, setPayAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState("");

  const handleCheck = async (acctToCheck?: string) => {
    const target = (acctToCheck ?? acctInput).trim();
    if (!target) return;
    setError("");
    setLoading(true);
    const res = await apiFetch(`/api/public/check-balance/${encodeURIComponent(target)}`);
    setLoading(false);
    if (res?.error) {
      setAccount(null);
      setError(res.error);
      return;
    }
    setAccount(res);
    setPayAmount(res.totalUnpaid > 0 ? String(res.totalUnpaid) : "");
  };

  useEffect(() => {
    if (initialAcct) handleCheck(initialAcct);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialAcct]);

  const handlePayNow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!account) return;
    const numericAmt = Number(payAmount);
    if (!numericAmt || numericAmt < 10) {
      return setError("Ilagay ang valid na halaga (minimum ₱10).");
    }
    if (account.totalUnpaid > 0 && numericAmt < account.totalUnpaid) {
      return setError(`Full payment ang kailangan: minimum ₱${account.totalUnpaid.toFixed(2)}.`);
    }

    setError("");
    setPaying(true);
    const res = await apiFetch("/api/portal/paymongo-checkout", {
      method: "POST",
      body: JSON.stringify({
        accountNumber: account.accountNumber,
        customAmount: numericAmt,
      }),
    });
    setPaying(false);

    if (res?.error) {
      setError(res.error);
      return;
    }
    if (res?.checkoutUrl) {
      window.location.href = res.checkoutUrl;
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5 shadow-2xl">
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto mb-2">
            <CreditCard className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-extrabold text-white">Express Bills Payment</h1>
          <p className="text-xs text-slate-400">
            GCash, Maya, QRPh, GrabPay & Card • Instant Auto-Reconnect
          </p>
        </div>

        {statusParam === "success" && (
          <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs text-center space-y-1">
            <CheckCircle2 className="w-6 h-6 mx-auto text-emerald-400" />
            <p className="font-bold text-sm">Payment Received!</p>
            <p>Awtomatikong ire-reconnect ang iyong linya sa loob ng ilang segundo.</p>
          </div>
        )}

        {statusParam === "cancelled" && (
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Na-cancel ang payment. Pwede mong subukan ulit anumang oras.</span>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleCheck();
          }}
          className="flex gap-2"
        >
          <input
            required
            placeholder="Enter Account No. (e.g. RMS-0001)"
            value={acctInput}
            onChange={(e) => setAcctInput(e.target.value)}
            className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm focus:outline-none focus:border-emerald-500"
          />
          <button
            disabled={loading}
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-xs flex items-center gap-1.5 shrink-0"
          >
            <Search className="w-4 h-4" />
            {loading ? "Checking..." : "Check"}
          </button>
        </form>

        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {account && (
          <form onSubmit={handlePayNow} className="space-y-4 pt-2 border-t border-slate-800">
            <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Provider</span>
                <span className="font-bold text-white">{account.companyName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Subscriber</span>
                <span className="font-semibold text-slate-200">{account.maskedName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Plan</span>
                <span className="text-slate-200">{account.planName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-400">Status</span>
                <span className={`font-bold ${account.status === "ACTIVE" ? "text-emerald-400" : "text-rose-400"}`}>
                  {account.status}
                </span>
              </div>
              <div className="pt-2 border-t border-slate-800 flex justify-between items-center text-sm">
                <span className="text-slate-300 font-semibold">Total Balance Due</span>
                <span className="text-emerald-400 font-extrabold">
                  ₱{Number(account.totalUnpaid || 0).toFixed(2)}
                </span>
              </div>
            </div>

            {account.hasPaymongo ? (
              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">
                    Amount to Pay (Full balance or higher for advance credit)
                  </label>
                  <input
                    required
                    type="number"
                    min={account.totalUnpaid > 0 ? account.totalUnpaid : 10}
                    step="0.01"
                    placeholder="Enter amount (₱)"
                    value={payAmount}
                    onChange={(e) => setPayAmount(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-bold text-white focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <button
                  disabled={paying}
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition"
                >
                  {paying ? "Redirecting to PayMongo..." : `Pay ₱${Number(payAmount || 0).toFixed(2)} Now`}
                </button>
                <p className="text-[10px] text-center text-slate-500 flex items-center justify-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                  Secured by PayMongo • Exact amount, no hidden fees
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs text-center">
                Hindi pa naka-enable ang PayMongo para sa ISP branch na ito. Gamitin ang Client Portal para mag-upload ng payment proof.
              </div>
            )}
          </form>
        )}

        <div className="text-center pt-2 border-t border-slate-800">
          <Link
            href="/portal"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-emerald-400 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Go to Client Portal
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ExpressPayPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
          Loading...
        </div>
      }
    >
      <ExpressPayContent />
    </Suspense>
  );
}