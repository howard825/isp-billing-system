'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || 'https://billing-api.swifftnet.site';

interface RouterInfo {
  id: string;
  name: string;
  ipAddress: string;
  isOnline: boolean;
}

interface PoolSummary {
  name: string;
  ranges: string;
  total: number;
}

interface TelemetrySnapshot {
  id: string;
  tenantId: string;
  routerId: string;
  sourceType: string;
  activeLeases: number;
  poolTotal: number;
  leaseUtilPct: number;
  dnsQpm: number;
  cacheHitPct: number;
  blocked24h: number;
  cpuLoad?: number | null;
  isHealthy: boolean;
  payloadJson?: {
    pools?: PoolSummary[];
    uptime?: string | null;
    freeMemory?: string | null;
    boardName?: string | null;
  } | null;
  updatedAt?: string;
  router?: RouterInfo;
}

interface TelemetryBucket {
  id: string;
  routerId: string;
  granularity: string;
  bucketStart: string;
  dhcpReqCount: number;
  dnsQueryCount: number;
  blockedCount: number;
  avgLatencyMs: number;
}

interface DhcpLeaseRecord {
  id: string;
  routerId: string;
  ipAddress: string;
  macAddress: string;
  hostName?: string | null;
  subnet?: string | null;
  serverName?: string | null;
  status: string;
  expiresAt?: string | null;
  lastSeenAt: string;
  router?: { id: string; name: string };
}

interface NetworkSecurityEvent {
  id: string;
  routerId: string;
  severity: string;
  eventType: string;
  target: string;
  details?: string | null;
  detectedAt: string;
}

interface SubscriberSearchItem {
  id: string;
  accountNumber: string;
  fullName: string;
  pppoeUsername: string;
  status: string;
}

interface SearchResults {
  leases: DhcpLeaseRecord[];
  subscribers: SubscriberSearchItem[];
}

interface GeoCountry {
  countryCode: string;
  countryName: string;
  count: number;
}

interface GeoConnection {
  id: string;
  srcIp: string;
  dstIp: string;
  countryCode: string;
  countryName: string;
  protocol: string;
  port: number | null;
  serviceLabel?: string | null;
  isTunnel: boolean;
  hitCount: number;
  lastSeenAt: string;
  router?: { id: string; name: string };
}

interface DnsDomainRow {
  id: string;
  domain: string;
  queryCount: number;
  blockedCount: number;
}

type StreamStatus = 'CONNECTING' | 'LIVE' | 'RECONNECTING';

function getAuthToken(): string {
  if (typeof window === 'undefined') return '';
  return (
    localStorage.getItem('token') ||
    localStorage.getItem('rms_token') ||
    localStorage.getItem('authToken') ||
    ''
  );
}

function formatTimeShort(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '—';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function ActivityChart24h({ buckets }: { buckets: TelemetryBucket[] }) {
  const width = 640;
  const height = 180;
  const pad = 24;

  const { dnsPath, dhcpPath, maxVal } = useMemo(() => {
    const slice = (buckets || []).slice(-48);
    if (slice.length === 0) {
      return { dnsPath: '', dhcpPath: '', maxVal: 10 };
    }

    const maxD = Math.max(
      1,
      ...slice.map((b) =>
        Math.max(Number(b.dnsQueryCount || 0), Number(b.dhcpReqCount || 0))
      )
    );

    const toPoints = (key: 'dnsQueryCount' | 'dhcpReqCount') =>
      slice
        .map((b, idx) => {
          const x =
            pad + (idx / Math.max(1, slice.length - 1)) * (width - pad * 2);
          const val = Number(b[key] || 0);
          const y = height - pad - (val / maxD) * (height - pad * 2);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    return {
      dnsPath: toPoints('dnsQueryCount'),
      dhcpPath: toPoints('dhcpReqCount'),
      maxVal: maxD,
    };
  }, [buckets]);

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            DHCP &amp; DNS Activity (24h Buckets)
          </h3>
          <p className="text-xs text-slate-400">
            Live via SSE • Max bucket: {maxVal}
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            DNS Cache/Queries
          </span>
          <span className="flex items-center gap-1.5 text-sky-400">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-400" />
            DHCP Leases
          </span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-44 overflow-visible"
      >
        <line
          x1={pad}
          y1={height - pad}
          x2={width - pad}
          y2={height - pad}
          stroke="#1e293b"
          strokeWidth="1"
        />
        {dnsPath && (
          <path d={dnsPath} fill="none" stroke="#34d399" strokeWidth="2.2" />
        )}
        {dhcpPath && (
          <path d={dhcpPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
        )}
      </svg>
    </div>
  );
}

export default function NetworkTelemetryDashboard() {
  const [snapshots, setSnapshots] = useState<TelemetrySnapshot[]>([]);
  const [buckets, setBuckets] = useState<TelemetryBucket[]>([]);
  const [leases, setLeases] = useState<DhcpLeaseRecord[]>([]);
  const [routers, setRouters] = useState<RouterInfo[]>([]);
  const [securityEvents, setSecurityEvents] = useState<NetworkSecurityEvent[]>([]);
  const [streamStatus, setStreamStatus] = useState<StreamStatus>('CONNECTING');
  const [lastPushAt, setLastPushAt] = useState<string | null>(null);

  // Phase 4: GeoIP & DNS Filtering State
  const [hideTunnels, setHideTunnels] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [countries, setCountries] = useState<GeoCountry[]>([]);
  const [connections, setConnections] = useState<GeoConnection[]>([]);
  const [topDomains, setTopDomains] = useState<DnsDomainRow[]>([]);

  // Ctrl + K Search State
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchResults, setSearchResults] = useState<SearchResults>({
    leases: [],
    subscribers: [],
  });
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [token, setToken] = useState('');

  useEffect(() => {
    setToken(getAuthToken());
  }, []);

  // 1. Initial DB Hydration
  const fetchOverview = useCallback(async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE}/api/telemetry/overview`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      const data = await res.json();
      setSnapshots(data.snapshots || []);
      setBuckets(data.buckets || []);
      setLeases(data.leases || []);
      setRouters(data.routers || []);
      setSecurityEvents(data.securityEvents || []);
    } catch (err) {
      console.error('Overview fetch error:', err);
    }
  }, [token]);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  // Phase 4: GeoIP + DNS Fetch
  const fetchGeoDns = useCallback(async () => {
    if (!token) return;
    try {
      const params = new URLSearchParams();
      if (hideTunnels) params.set('hideTunnels', 'true');
      if (selectedCountry) params.set('country', selectedCountry);
      const res = await fetch(
        `${API_BASE}/api/telemetry/geo-dns?${params.toString()}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (!res.ok) return;
      const data = await res.json();
      setCountries(data.countries || []);
      setConnections(data.connections || []);
      setTopDomains(data.topDomains || []);
    } catch {
      // Ignore transient Geo/DNS fetch errors
    }
  }, [token, hideTunnels, selectedCountry]);

  useEffect(() => {
    void fetchGeoDns();
  }, [fetchGeoDns]);

  // 2. Live SSE Stream (Auto-reconnect, walang manual refresh)
  useEffect(() => {
    if (!token) return;
    let es: EventSource | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
    let closedByUnmount = false;

    const connectStream = () => {
      if (closedByUnmount) return;
      setStreamStatus('CONNECTING');
      es = new EventSource(
        `${API_BASE}/api/telemetry/stream?token=${encodeURIComponent(token)}`
      );

      es.onopen = () => {
        setStreamStatus('LIVE');
      };

      es.onmessage = (event: MessageEvent<string>) => {
        try {
          const payload = JSON.parse(event.data);
          setLastPushAt(payload.ts || new Date().toISOString());

          if (payload.type === 'snapshot' && payload.snapshot) {
            const snap = payload.snapshot as TelemetrySnapshot;
            setSnapshots((prev) => {
              const idx = prev.findIndex(
                (s) =>
                  s.routerId === snap.routerId &&
                  s.sourceType === snap.sourceType
              );
              if (idx >= 0) {
                const copy = [...prev];
                copy[idx] = { ...copy[idx], ...snap };
                return copy;
              }
              return [snap, ...prev];
            });

            setRouters((prev) =>
              prev.map((r) =>
                r.id === snap.routerId ? { ...r, isOnline: true } : r
              )
            );

            void fetchOverview();
          } else if (payload.type === 'service_health') {
            setRouters((prev) =>
              prev.map((r) =>
                r.id === payload.routerId
                  ? { ...r, isOnline: Boolean(payload.isHealthy) }
                  : r
              )
            );
          } else if (payload.type === 'security_alert' && payload.event) {
            const ev = payload.event as NetworkSecurityEvent;
            setSecurityEvents((prev) => [ev, ...prev].slice(0, 25));
            void fetchGeoDns();
          } else if (payload.type === 'geo_update') {
            void fetchGeoDns();
          }
        } catch {
          // Ignore malformed SSE frame
        }
      };

      es.onerror = () => {
        setStreamStatus('RECONNECTING');
        es?.close();
        if (!closedByUnmount) {
          reconnectTimer = setTimeout(connectStream, 4000);
        }
      };
    };

    connectStream();

    return () => {
      closedByUnmount = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      es?.close();
    };
  }, [token, fetchOverview, fetchGeoDns]);

  // 3. Ctrl + K Shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (searchOpen) {
      const t = setTimeout(() => searchInputRef.current?.focus(), 50);
      return () => clearTimeout(t);
    }
  }, [searchOpen]);

  // Debounced API Search
  useEffect(() => {
    if (!searchOpen || !token) return;
    const t = setTimeout(async () => {
      try {
        const res = await fetch(
          `${API_BASE}/api/telemetry/search?q=${encodeURIComponent(query)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) return;
        const data = await res.json();
        setSearchResults({
          leases: data.leases || [],
          subscribers: data.subscribers || [],
        });
      } catch {
        // Ignore transient search errors
      }
    }, 220);
    return () => clearTimeout(t);
  }, [query, searchOpen, token]);

  // Aggregated KPIs
  const kpis = useMemo(() => {
    const dhcpSnaps = snapshots.filter((s) => s.sourceType === 'MIKROTIK_DHCP');
    const activeLeases = dhcpSnaps.reduce(
      (sum, s) => sum + Number(s.activeLeases || 0),
      0
    );
    const poolTotal = dhcpSnaps.reduce(
      (sum, s) => sum + Number(s.poolTotal || 0),
      0
    );
    const leaseUtilPct =
      poolTotal > 0
        ? Math.min(100, Number(((activeLeases / poolTotal) * 100).toFixed(1)))
        : 0;
    const dnsQpm = dhcpSnaps.reduce((sum, s) => sum + Number(s.dnsQpm || 0), 0);
    const blocked24h = snapshots.reduce(
      (sum, s) => sum + Number(s.blocked24h || 0),
      0
    );
    const routersUp = routers.filter((r) => r.isOnline).length;

    return {
      activeLeases,
      poolTotal,
      leaseUtilPct,
      dnsQpm,
      blocked24h,
      routersUp,
      routersTotal: routers.length,
    };
  }, [snapshots, routers]);

  const subnets = useMemo(() => {
    const list: Array<{
      routerName: string;
      name: string;
      ranges: string;
      total: number;
    }> = [];
    for (const snap of snapshots) {
      const pools = snap.payloadJson?.pools || [];
      for (const p of pools) {
        list.push({
          routerName: snap.router?.name || snap.routerId,
          name: p.name,
          ranges: p.ranges,
          total: Number(p.total || 0),
        });
      }
    }
    return list;
  }, [snapshots]);

  const filteredLeases = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return leases;
    return leases.filter(
      (l) =>
        String(l.ipAddress || '').toLowerCase().includes(q) ||
        String(l.macAddress || '').toLowerCase().includes(q) ||
        String(l.hostName || '').toLowerCase().includes(q)
    );
  }, [leases, query]);

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-6 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight">
            Network Telemetry &amp; NOC
          </h1>
          <p className="text-xs text-slate-400">
            Persisted in PostgreSQL • Streamed live via SSE (no manual refresh)
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="px-3 py-2 text-xs bg-slate-900 border border-slate-700 rounded-lg text-slate-300 hover:border-emerald-500"
          >
            Search IP, MAC, host...{' '}
            <span className="ml-2 text-slate-500">Ctrl + K</span>
          </button>

          <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-900 border border-slate-800 text-xs">
            <span
              className={`w-2 h-2 rounded-full ${
                streamStatus === 'LIVE'
                  ? 'bg-emerald-400 animate-pulse'
                  : streamStatus === 'RECONNECTING'
                  ? 'bg-amber-400'
                  : 'bg-slate-500'
              }`}
            />
            <span>{streamStatus}</span>
            {lastPushAt && (
              <span className="text-slate-500">
                • {formatTimeShort(lastPushAt)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Top KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Active DHCP Leases</div>
          <div className="text-2xl font-bold text-emerald-400 mt-1">
            {kpis.activeLeases}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            of {kpis.poolTotal} pool IPs
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Lease Utilization</div>
          <div className="text-2xl font-bold text-sky-400 mt-1">
            {kpis.leaseUtilPct}%
          </div>
          <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
            <div
              className="h-full bg-sky-400"
              style={{ width: `${Math.min(100, kpis.leaseUtilPct)}%` }}
            />
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">DNS Cache Entries</div>
          <div className="text-2xl font-bold text-indigo-400 mt-1">
            {kpis.dnsQpm}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            MikroTik / DNS collector
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Blocked Queries (24h)</div>
          <div className="text-2xl font-bold text-rose-400 mt-1">
            {kpis.blocked24h}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            DNS / Firewall events
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="text-xs text-slate-400">Router Health</div>
          <div className="text-2xl font-bold text-slate-100 mt-1">
            {kpis.routersUp}/{kpis.routersTotal}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            MikroTik nodes online
          </div>
        </div>
      </div>

      {/* Main Grid: Chart + Subnet Utilization */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2">
          <ActivityChart24h buckets={buckets} />
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Subnet / Pool Utilization
          </h3>
          {subnets.length === 0 ? (
            <p className="text-xs text-slate-500">
              Wala pang pool snapshot. Hintayin ang unang collector cycle.
            </p>
          ) : (
            <div className="space-y-2.5 max-h-44 overflow-y-auto pr-1">
              {subnets.map((s, idx) => (
                <div key={`${s.routerName}-${s.name}-${idx}`} className="text-xs">
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-200">{s.name}</span>
                    <span className="text-slate-400">{s.total} IPs</span>
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {s.routerName} • {s.ranges}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Phase 4: GeoIP Connections + DNS Top Domains */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Where Your Network Connects
              </h3>
              <p className="text-xs text-slate-400">
                GeoIP-cached outbound connections • Click country to filter
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <label className="flex items-center gap-1.5 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideTunnels}
                  onChange={(e) => setHideTunnels(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800"
                />
                Hide VPN/Tunnels
              </label>
              {selectedCountry && (
                <button
                  type="button"
                  onClick={() => setSelectedCountry('')}
                  className="px-2 py-1 rounded bg-slate-800 text-emerald-300 hover:bg-slate-700"
                >
                  {selectedCountry} ✕
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {countries.map((c) => {
              const active = selectedCountry === c.countryCode;
              return (
                <button
                  key={c.countryCode}
                  type="button"
                  onClick={() =>
                    setSelectedCountry(active ? '' : c.countryCode)
                  }
                  className={`px-2.5 py-1 rounded-md text-xs border transition ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  {c.countryName} ({c.countryCode}) • {c.count}
                </button>
              );
            })}
            {countries.length === 0 && (
              <span className="text-xs text-slate-500">
                Wala pang GeoIP connections sa 24h window.
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Destination</th>
                  <th className="py-2 pr-3">Country</th>
                  <th className="py-2 pr-3">Service</th>
                  <th className="py-2 pr-3">Router</th>
                  <th className="py-2">Hits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {connections.slice(0, 12).map((c) => (
                  <tr key={c.id}>
                    <td className="py-2 pr-3 font-mono text-sky-300">
                      {c.dstIp}
                      {c.port ? `:${c.port}` : ''}
                    </td>
                    <td className="py-2 pr-3 text-slate-200">
                      {c.countryName} ({c.countryCode})
                    </td>
                    <td className="py-2 pr-3 text-slate-300">
                      {c.serviceLabel || c.protocol.toUpperCase()}
                      {c.isTunnel && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px]">
                          VPN
                        </span>
                      )}
                    </td>
                    <td className="py-2 pr-3 text-slate-400">
                      {c.router?.name || '—'}
                    </td>
                    <td className="py-2 text-slate-300">{c.hitCount}</td>
                  </tr>
                ))}
                {connections.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-4 text-center text-slate-500">
                      Walang outbound connection records.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-100">
            Top Queried Domains (DNS)
          </h3>
          {topDomains.length === 0 ? (
            <p className="text-xs text-slate-500">
              Walang DNS domain records pa. I-set ang ADGUARD_URL para ma-populate.
            </p>
          ) : (
            <div className="space-y-2 max-h-72 overflow-y-auto pr-1 text-xs">
              {topDomains.slice(0, 15).map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-2"
                >
                  <span className="font-mono text-slate-200 truncate">
                    {d.domain}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-emerald-400">{d.queryCount}</span>
                    {d.blockedCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px]">
                        -{d.blockedCount}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom Grid: DHCP Lease Table + Service Health & Security */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-100">
              DHCP Lease Details
            </h3>
            <span className="text-xs text-slate-400">
              {filteredLeases.length} records
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-3">IP Address</th>
                  <th className="py-2 pr-3">MAC Address</th>
                  <th className="py-2 pr-3">Host / Comment</th>
                  <th className="py-2 pr-3">Router</th>
                  <th className="py-2">State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {filteredLeases.slice(0, 30).map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-3 font-mono text-emerald-300">
                      {l.ipAddress}
                    </td>
                    <td className="py-2 pr-3 font-mono text-slate-300">
                      {l.macAddress}
                    </td>
                    <td className="py-2 pr-3 text-slate-200">
                      {l.hostName || '—'}
                    </td>
                    <td className="py-2 pr-3 text-slate-400">
                      {l.router?.name || '—'}
                    </td>
                    <td className="py-2">
                      <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-200 text-[11px]">
                        {l.status}
                      </span>
                    </td>
                  </tr>
                ))}
                {filteredLeases.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-slate-500">
                      Walang DHCP lease records pa sa DB.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          {/* Service Health */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Service Health
            </h3>
            {routers.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between text-xs bg-slate-950/60 border border-slate-800/80 rounded-lg px-3 py-2"
              >
                <div>
                  <div className="font-medium text-slate-200">{r.name}</div>
                  <div className="text-[11px] text-slate-500">{r.ipAddress}</div>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-medium ${
                    r.isOnline
                      ? 'bg-emerald-500/15 text-emerald-400'
                      : 'bg-rose-500/15 text-rose-400'
                  }`}
                >
                  {r.isOnline ? 'Online' : 'Offline'}
                </span>
              </div>
            ))}
          </div>

          {/* Security / DNS Events */}
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Recent Security Events
            </h3>
            {securityEvents.length === 0 ? (
              <p className="text-xs text-slate-500">
                Walang recorded security alerts.
              </p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {securityEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="text-xs bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold text-amber-300">
                        {ev.eventType}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {formatTimeShort(ev.detectedAt)}
                      </span>
                    </div>
                    <div className="text-slate-300 mt-0.5">{ev.target}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Ctrl + K Search Modal */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-slate-900 border border-slate-700 rounded-xl overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-3 border-b border-slate-800 flex items-center gap-2">
              <input
                ref={searchInputRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search IP, MAC, hostname, subscriber..."
                className="w-full bg-transparent text-sm text-slate-100 outline-none"
              />
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="text-xs text-slate-400 hover:text-white px-2"
              >
                ESC
              </button>
            </div>

            <div className="max-h-80 overflow-y-auto p-3 space-y-3 text-xs">
              <div>
                <div className="text-[11px] uppercase text-slate-500 mb-1">
                  DHCP Leases
                </div>
                {searchResults.leases.map((l) => (
                  <div
                    key={l.id}
                    className="py-1.5 px-2 rounded hover:bg-slate-800 flex justify-between"
                  >
                    <span className="font-mono text-emerald-300">
                      {l.ipAddress}
                    </span>
                    <span className="text-slate-300">
                      {l.hostName || l.macAddress}
                    </span>
                  </div>
                ))}
                {searchResults.leases.length === 0 && (
                  <div className="text-slate-500 px-2">No lease matches.</div>
                )}
              </div>

              <div>
                <div className="text-[11px] uppercase text-slate-500 mb-1">
                  Subscribers
                </div>
                {searchResults.subscribers.map((s) => (
                  <div
                    key={s.id}
                    className="py-1.5 px-2 rounded hover:bg-slate-800 flex justify-between"
                  >
                    <span className="text-slate-200">{s.fullName}</span>
                    <span className="text-slate-400">{s.accountNumber}</span>
                  </div>
                ))}
                {searchResults.subscribers.length === 0 && (
                  <div className="text-slate-500 px-2">
                    No subscriber matches.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}