"use client";

import React, { useState, useEffect } from "react";
import Navbar from "@/components/Navbar";
import { apiFetch } from "@/lib/api";
import { MapPin, CheckCircle2, Send } from "lucide-react";

export default function ApplyPage() {
  const [tenants, setTenants] = useState<any[]>([]);
  const [selectedTenantId, setSelectedTenantId] = useState("");
  const [form, setForm] = useState({
    fullName: "",
    phone: "",
    address: "",
    coordinates: "",
    branchId: "",
    planId: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    apiFetch("/api/public/isp-options").then((data) => {
      if (Array.isArray(data)) {
        setTenants(data);
        if (data.length === 1) setSelectedTenantId(data[0].id);
      }
    });
  }, []);

  const currentTenant = tenants.find((t) => t.id === selectedTenantId);
  const branches = currentTenant?.branches || [];
  const filteredPlans = (currentTenant?.plans || []).filter(
    (p: any) => !form.branchId || p.branchId === form.branchId
  );

  const handlePinLocation = () => {
    if (!navigator.geolocation) return alert("Geolocation not supported.");
    navigator.geolocation.getCurrentPosition(
      (pos) =>
        setForm((prev) => ({
          ...prev,
          coordinates: `${pos.coords.latitude.toFixed(6)}, ${pos.coords.longitude.toFixed(6)}`,
        })),
      () => alert("Unable to retrieve GPS location.")
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const res = await apiFetch("/api/applications", {
      method: "POST",
      body: JSON.stringify(form),
    });
    setSubmitting(false);
    if (!res.error) setSubmitted(true);
    else alert(res.error);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />
      <main className="max-w-xl mx-auto px-4 py-12">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 md:p-8">
          {submitted ? (
            <div className="text-center py-8 space-y-4">
              <CheckCircle2 className="w-14 h-14 text-emerald-400 mx-auto" />
              <h2 className="text-2xl font-bold text-white">Application Received!</h2>
              <p className="text-slate-400 text-sm">
                Salamat sa pag-apply. I-che-check ng aming branch team ang iyong area coverage at tatawagan ka.
              </p>
            </div>
          ) : (
            <>
              <h1 className="text-2xl font-bold text-white">Apply for Fiber Internet</h1>
              <p className="text-slate-400 text-sm mt-1 mb-6">
                Piliin ang iyong Internet Service Provider at i-pin ang lokasyon ng bahay.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="text-xs text-slate-400 block mb-1">Internet Service Provider (ISP)</label>
                  <select
                    required
                    value={selectedTenantId}
                    onChange={(e) => {
                      setSelectedTenantId(e.target.value);
                      setForm({ ...form, branchId: "", planId: "" });
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  >
                    <option value="">Select ISP Provider</option>
                    {tenants.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.companyName}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  required
                  placeholder="Full Name"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
                <input
                  required
                  placeholder="Mobile Number"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />
                <input
                  required
                  placeholder="Complete Address"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                />

                <div className="flex gap-2">
                  <input
                    placeholder="GPS Coordinates (Lat, Lng)"
                    value={form.coordinates}
                    onChange={(e) => setForm({ ...form, coordinates: e.target.value })}
                    className="flex-1 px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm font-mono"
                  />
                  <button
                    type="button"
                    onClick={handlePinLocation}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-semibold flex items-center gap-1.5"
                  >
                    <MapPin className="w-4 h-4" /> Pin GPS
                  </button>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <select
                    required
                    value={form.branchId}
                    onChange={(e) => setForm({ ...form, branchId: e.target.value, planId: "" })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  >
                    <option value="">Select Branch</option>
                    {branches.map((b: any) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </select>

                  <select
                    required
                    value={form.planId}
                    onChange={(e) => setForm({ ...form, planId: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-sm"
                  >
                    <option value="">Select Plan</option>
                    {filteredPlans.map((p: any) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — ₱{p.price}/mo
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  disabled={submitting}
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold text-sm flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {submitting ? "Submitting..." : "Submit Application"}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}