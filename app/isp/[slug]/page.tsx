"use client";

import React, { useEffect, useState, Suspense } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { apiFetch } from "@/lib/api";
import { Wifi, Smartphone, ArrowRight, ShieldCheck } from "lucide-react";

function IspStorefrontContent() {
  const params = useParams();
  const [isp, setIsp] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!params?.slug) return;
    apiFetch(`/api/public/storefront/${params.slug}`).then((data) => {
      if (data.error) setError(data.error);
      else setIsp(data);
    });
  }, [params]);

  if (error) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        {error}
      </div>
    );
  }
  if (!isp) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
        Loading ISP storefront...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <header className="border-b border-slate-800 bg-slate-950/90 sticky top-0 z-30">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2 font-bold text-white">
            <Wifi className="w-5 h-5 text-emerald-400" />
            <span>{isp.companyName}</span>
          </div>
          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/portal"
              className="px-3.5 py-2 rounded-lg bg-slate-900 border border-slate-700 hover:bg-slate-800"
            >
              Subscriber Portal
            </Link>
            <Link
              href="/apply"
              className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold"
            >
              Apply Now
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-16 space-y-14">
        <div className="text-center max-w-2xl mx-auto space-y-4">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" /> Official Fiber Internet Provider
          </span>
          <h1 className="text-4xl md:text-5xl font-extrabold text-white tracking-tight">
            {isp.heroTitle || `Fast, Reliable Fiber Internet by ${isp.companyName}`}
          </h1>
          <p className="text-slate-400 text-sm md:text-base">
            {isp.heroSubtitle ||
              "Unlimited high-speed fiber internet with 24/7 online billing portal and instant GCash/Maya payment support."}
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link
              href="/apply"
              className="px-6 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm inline-flex items-center gap-2"
            >
              Apply for Installation <ArrowRight className="w-4 h-4" />
            </Link>
            {isp.androidAppUrl && (
              <a
                href={isp.androidAppUrl}
                target="_blank"
                rel="noreferrer"
                className="px-6 py-3 rounded-xl bg-slate-900 border border-slate-700 hover:bg-slate-800 text-white font-semibold text-sm inline-flex items-center gap-2"
              >
                <Smartphone className="w-4 h-4 text-emerald-400" /> Download Client App
              </a>
            )}
          </div>
        </div>

        <section className="space-y-6">
          <h2 className="text-2xl font-bold text-white text-center">Available Fiber Plans</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {isp.plans?.map((p: any) => (
              <div
                key={p.id}
                className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <h3 className="text-lg font-bold text-white">{p.name}</h3>
                  <p className="text-3xl font-extrabold text-emerald-400 mt-2">
                    ₱{p.price}
                    <span className="text-xs font-normal text-slate-400">/month</span>
                  </p>
                </div>
                <Link
                  href="/apply"
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-emerald-500 hover:text-slate-950 text-center text-xs font-bold transition"
                >
                  Select Plan
                </Link>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}

export default function IspStorefrontPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center">
          Loading ISP storefront...
        </div>
      }
    >
      <IspStorefrontContent />
    </Suspense>
  );
}