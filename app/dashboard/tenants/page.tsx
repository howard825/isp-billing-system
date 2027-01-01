"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { Building2 } from "lucide-react";

export default function TenantsPage() {
  const [tenants, setTenants] = useState<any[]>([]);

  const loadTenants = async () => {
    const data = await apiFetch("/api/admin/tenants");
    if (Array.isArray(data)) setTenants(data);
  };

  useEffect(() => {
    loadTenants();
  }, []);

  const updateTenant = async (id: string, payload: any) => {
    await apiFetch(`/api/admin/tenants/${id}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    });
    loadTenants();
  };

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
      <h2 className="text-lg font-bold text-white flex items-center gap-2">
        <Building2 className="w-5 h-5 text-emerald-400" /> Registered ISP Tenants ({tenants.length})
      </h2>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="text-xs text-slate-400 uppercase border-b border-slate-800">
            <tr>
              <th className="py-3 px-2">ISP Company</th>
              <th className="py-3 px-2">Usage</th>
              <th className="py-3 px-2">Subscription Plan</th>
              <th className="py-3 px-2 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {tenants.map((t) => (
              <tr key={t.id}>
                <td className="py-3 px-2">
                  <p className="font-bold text-white">{t.companyName}</p>
                  <p className="text-xs text-slate-400 font-mono">{t.slug}</p>
                </td>
                <td className="py-3 px-2 text-xs text-slate-300">
                  Subs: <strong>{t._count?.subscribers}</strong> / {t.maxSubscribers} • Routers:{" "}
                  <strong>{t._count?.routers}</strong> / {t.maxRouters}
                </td>
                <td className="py-3 px-2">
                  <select
                    value={t.planTier}
                    onChange={(e) => updateTenant(t.id, { planTier: e.target.value })}
                    className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-700 text-xs"
                  >
                    <option value="STARTER">STARTER (100 / 1)</option>
                    <option value="BASIC">BASIC (500 / 3)</option>
                    <option value="BUSINESS">BUSINESS (1,000 / 5)</option>
                    <option value="PRO">PRO (2,000 / 8)</option>
                    <option value="ENTERPRISE">ENTERPRISE (5,000 / 10)</option>
                  </select>
                </td>
                <td className="py-3 px-2 text-right">
                  <button
                    onClick={() => updateTenant(t.id, { planTier: t.planTier, isActive: !t.isActive })}
                    className={`px-3 py-1 rounded-lg text-xs font-bold ${
                      t.isActive ? "bg-emerald-500/20 text-emerald-400" : "bg-rose-500/20 text-rose-400"
                    }`}
                  >
                    {t.isActive ? "ACTIVE" : "SUSPENDED"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}