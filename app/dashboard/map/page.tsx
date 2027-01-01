"use client";

import React, { useEffect, useState } from "react";
import { apiFetch } from "@/lib/api";
import { MapPin, Network, Users, ExternalLink, Search } from "lucide-react";

export default function CoverageMapPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [ponNodes, setPonNodes] = useState<any[]>([]);
  const [subscribers, setSubscribers] = useState<any[]>([]);
  const [selectedBranch, setSelectedBranch] = useState("ALL");
  const [search, setSearch] = useState("");
  const [activePin, setActivePin] = useState<{ label: string; coords: string } | null>(null);

  useEffect(() => {
    Promise.all([apiFetch("/api/branches"), apiFetch("/api/pon"), apiFetch("/api/subscribers")]).then(
      ([br, pon, subs]) => {
        if (Array.isArray(br)) setBranches(br);
        if (Array.isArray(pon)) {
          setPonNodes(pon);
          const firstWithCoords = pon.find((n: any) => n.coordinates);
          if (firstWithCoords) setActivePin({ label: firstWithCoords.name, coords: firstWithCoords.coordinates });
        }
        if (Array.isArray(subs)) {
          setSubscribers(subs);
          if (!activePin) {
            const firstSubPin = subs.find((s: any) => s.coordinates);
            if (firstSubPin) setActivePin({ label: firstSubPin.fullName, coords: firstSubPin.coordinates });
          }
        }
      }
    );
  }, []);

  const filteredPon = ponNodes.filter(
    (n) =>
      (selectedBranch === "ALL" || n.branchId === selectedBranch) &&
      (n.name.toLowerCase().includes(search.toLowerCase()) || (n.coordinates || "").includes(search))
  );

  const pinnedSubs = subscribers.filter(
    (s) =>
      s.coordinates &&
      (selectedBranch === "ALL" || s.branchId === selectedBranch) &&
      (s.fullName.toLowerCase().includes(search.toLowerCase()) ||
        s.accountNumber.toLowerCase().includes(search.toLowerCase()) ||
        s.address.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-white flex items-center gap-2">
            <MapPin className="w-5 h-5 text-emerald-400" /> Fiber Coverage & Subscriber GPS Map
          </h1>
          <p className="text-xs text-slate-400">
            Tingnan ang available NAP/PON box ports at GPS pins ng bawat subscriber sa mapa.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              placeholder="Search NAP box or client..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs"
            />
          </div>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs"
          >
            <option value="ALL">All Branches</option>
            {branches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Interactive Map Preview Frame */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs">
          <span className="text-slate-300 font-semibold">
            {activePin ? `Viewing Pin: ${activePin.label} (${activePin.coords})` : "Select any NAP Box or Subscriber pin below to preview"}
          </span>
          {activePin && (
            <a
              href={`https://www.google.com/maps?q=${encodeURIComponent(activePin.coords)}`}
              target="_blank"
              rel="noreferrer"
              className="text-emerald-400 hover:underline flex items-center gap-1 font-semibold"
            >
              Open Google Maps <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
        {activePin ? (
          <iframe
            title="Coverage Pin Map"
            className="w-full h-72 border-0 bg-slate-950"
            loading="lazy"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(activePin.coords)}&z=16&output=embed`}
          />
        ) : (
          <div className="h-48 flex items-center justify-center text-xs text-slate-500">
            Maglagay ng GPS Coordinates (Lat, Lng) sa PON Nodes o Subscribers para lumabas dito sa mapa.
          </div>
        )}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* PON / NAP BOXES */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-2">
            <Network className="w-4 h-4 text-blue-400" /> NAP Boxes & OLT Coverage ({filteredPon.length})
          </h2>
          <div className="space-y-2.5 max-h-96 overflow-y-auto">
            {filteredPon.map((n) => {
              const pct = Math.min(100, Math.round((n.portsUsed / (n.portsTotal || 1)) * 100));
              const available = Math.max(0, (n.portsTotal || 0) - (n.portsUsed || 0));
              return (
                <div
                  key={n.id}
                  onClick={() => n.coordinates && setActivePin({ label: n.name, coords: n.coordinates })}
                  className={`p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2 ${n.coordinates ? "cursor-pointer hover:border-blue-500/50" : ""}`}
                >
                  <div className="flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-white">
                        {n.name} <span className="text-slate-400 font-normal">({n.type})</span>
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {n.branch?.name} {n.coordinates ? `• ${n.coordinates}` : "• No GPS pin"}
                      </p>
                    </div>
                    <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${available > 0 ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                      {available} Free Ports
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SUBSCRIBER GPS PINS */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-white text-sm flex items-center gap-2">
            <Users className="w-4 h-4 text-emerald-400" /> Pinned Subscribers ({pinnedSubs.length})
          </h2>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {pinnedSubs.map((s) => (
              <div
                key={s.id}
                onClick={() => setActivePin({ label: `${s.accountNumber} - ${s.fullName}`, coords: s.coordinates })}
                className="p-3 rounded-xl bg-slate-950 border border-slate-800 hover:border-emerald-500/50 cursor-pointer flex items-center justify-between text-xs"
              >
                <div>
                  <p className="font-bold text-white">
                    {s.fullName} <span className="text-slate-400 font-mono text-[11px]">({s.accountNumber})</span>
                  </p>
                  <p className="text-[11px] text-slate-400">{s.address}</p>
                  <p className="text-[10px] font-mono text-emerald-400 mt-0.5">{s.coordinates}</p>
                </div>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${s.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                  {s.status}
                </span>
              </div>
            ))}
            {pinnedSubs.length === 0 && (
              <p className="text-xs text-slate-500">Wala pang subscribers na may GPS coordinates.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}