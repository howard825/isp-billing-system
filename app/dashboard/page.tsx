"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Activity, LifeBuoy, CheckCircle2 } from "lucide-react";

export default function DashboardOverviewPage() {
  const [data, setData] = useState<any>(null);
  const [tickets, setTickets] = useState<any[]>([]);

  const loadData = async () => {
    const [dash, tix] = await Promise.all([apiFetch("/api/dashboard"), apiFetch("/api/tickets")]);
    if (!dash.error) setData(dash);
    if (Array.isArray(tix)) setTickets(tix);
  };

  useEffect(() => {
    loadData();
  }, []);

  const resolveTicket = async (id: string) => {
    await apiFetch(`/api/tickets/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status: "RESOLVED" }),
    });
    loadData();
  };

  if (!data) return <div className="text-slate-400 text-sm">Loading dashboard metrics...</div>;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {[
          { label: "Total Subscribers", val: data.totalSubscribers, color: "text-white" },
          { label: "Active / Online", val: data.activeSubscribers, color: "text-emerald-400" },
          { label: "Disconnected", val: data.disconnectedSubscribers, color: "text-rose-400" },
          { label: "Paid Invoices", val: data.paidInvoices, color: "text-blue-400" },
          { label: "Pending Proofs", val: data.pendingPayments, color: "text-amber-400" },
          { label: "New Applications", val: data.pendingApps, color: "text-purple-400" },
        ].map((kpi) => (
          <div key={kpi.label} className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <p className="text-[11px] uppercase font-semibold text-slate-400">{kpi.label}</p>
            <p className={`text-2xl font-extrabold mt-1.5 ${kpi.color}`}>{kpi.val}</p>
          </div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Support Tickets */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2 text-sm">
            <LifeBuoy className="w-4 h-4 text-blue-400" /> Subscriber Support Tickets ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="text-xs text-slate-500">No support tickets reported.</p>
          ) : (
            tickets.map((t) => (
              <div
                key={t.id}
                className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex justify-between items-start gap-3"
              >
                <div>
                  <p className="font-semibold text-sm text-white">
                    {t.subject}{" "}
                    <span className="text-xs font-normal text-slate-400">
                      ({t.subscriber?.fullName} • {t.subscriber?.accountNumber})
                    </span>
                  </p>
                  <p className="text-xs text-slate-400 mt-1">{t.description}</p>
                </div>
                {t.status === "OPEN" ? (
                  <button
                    onClick={() => resolveTicket(t.id)}
                    className="px-2.5 py-1 rounded-lg bg-emerald-500/20 text-emerald-400 text-xs font-semibold shrink-0"
                  >
                    Mark Resolved
                  </button>
                ) : (
                  <span className="text-xs text-slate-500 flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> Resolved
                  </span>
                )}
              </div>
            ))
          )}
        </div>

        {/* System Activity / Audit Logs */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white flex items-center gap-2 text-sm">
            <Activity className="w-4 h-4 text-emerald-400" /> System Activity Log
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto">
            {data.logs?.map((log: any) => (
              <div key={log.id} className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span className="font-bold text-emerald-400">{log.action}</span>
                  <span>{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <p className="text-slate-200 mt-1">{log.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}