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
    avgLatencyMs?: number;
    dhcpActiveCount?: number;
    pppActiveCount?: number;
    uniqueDomains?: number;
    topDomains?: Array<{ domain: string; hits: number }>;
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
  id?: string;
  routerId?: string;
  srcIp: string;
  dstIp: string;
  countryCode: string;
  countryName: string;
  protocol: string;
  port: number | null;
  serviceLabel?: string | null;
  tcpState?: string | null;
  isTunnel: boolean;
  hitCount?: number;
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
  return d.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function timeAgo(iso?: string | null): string {
  if (!iso) return '—';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  return `${Math.floor(diffSec / 3600)}h ago`;
}

function ActivityChart({ buckets }: { buckets: TelemetryBucket[] }) {
  const width = 620;
  const height = 190;
  const padL = 34;
  const padR = 34;
  const padT = 18;
  const padB = 26;

  const { dnsPath, dhcpPath, maxVal, lastDns, lastDhcp, labels } = useMemo(() => {
    const slice = (buckets || []).slice(-48);
    if (slice.length === 0) {
      return {
        dnsPath: '',
        dhcpPath: '',
        maxVal: 10,
        lastDns: 0,
        lastDhcp: 0,
        labels: [] as string[],
      };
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
            padL + (idx / Math.max(1, slice.length - 1)) * (width - padL - padR);
          const val = Number(b[key] || 0);
          const y = height - padB - (val / maxD) * (height - padT - padB);
          return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(' ');

    const last = slice[slice.length - 1];
    const lbls = [
      formatTimeShort(slice[0]?.bucketStart),
      formatTimeShort(slice[Math.floor(slice.length / 2)]?.bucketStart),
      formatTimeShort(last?.bucketStart),
    ];

    return {
      dnsPath: toPoints('dnsQueryCount'),
      dhcpPath: toPoints('dhcpReqCount'),
      maxVal: maxD,
      lastDns: Number(last?.dnsQueryCount || 0),
      lastDhcp: Number(last?.dhcpReqCount || 0),
      labels: lbls,
    };
  }, [buckets]);

  return (
    <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 flex flex-col justify-between">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="text-sky-400 text-sm">⚡</span>
          <h3 className="text-sm font-semibold text-slate-100">
            DHCP &amp; DNS Activity
          </h3>
        </div>
        <span className="px-2 py-0.5 text-[11px] rounded bg-slate-900 border border-slate-700 text-slate-300">
          Live 1s / SSE • Max {maxVal}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-44">
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = height - padB - t * (height - padT - padB);
          return (
            <line
              key={t}
              x1={padL}
              y1={y}
              x2={width - padR}
              y2={y}
              stroke="#1e293b"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
          );
        })}

        {dnsPath && (
          <path d={dnsPath} fill="none" stroke="#38bdf8" strokeWidth="2.2" />
        )}
        {dhcpPath && (
          <path d={dhcpPath} fill="none" stroke="#34d399" strokeWidth="2.2" />
        )}

        <g transform={`translate(${width - padR - 46}, ${padT + 2})`}>
          <rect
            width="44"
            height="18"
            rx="4"
            fill="#0284c7"
            fillOpacity="0.25"
            stroke="#38bdf8"
            strokeWidth="0.8"
          />
          <text
            x="22"
            y="12"
            textAnchor="middle"
            className="fill-sky-300 text-[10px] font-semibold"
          >
            {lastDns}
          </text>
        </g>
        <g transform={`translate(${width - padR - 46}, ${padT + 24})`}>
          <rect
            width="44"
            height="18"
            rx="4"
            fill="#059669"
            fillOpacity="0.25"
            stroke="#34d399"
            strokeWidth="0.8"
          />
          <text
            x="22"
            y="12"
            textAnchor="middle"
            className="fill-emerald-300 text-[10px] font-semibold"
          >
            {lastDhcp}
          </text>
        </g>

        {labels.length === 3 && (
          <>
            <text x={padL} y={height - 6} className="fill-slate-500 text-[10px]">
              {labels[0]}
            </text>
            <text
              x={width / 2}
              y={height - 6}
              textAnchor="middle"
              className="fill-slate-500 text-[10px]"
            >
              {labels[1]}
            </text>
            <text
              x={width - padR}
              y={height - 6}
              textAnchor="end"
              className="fill-slate-500 text-[10px]"
            >
              {labels[2]}
            </text>
          </>
        )}
      </svg>

      <div className="flex items-center justify-center gap-5 text-[11px] pt-1">
        <span className="flex items-center gap-1.5 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-sky-400" />
          DNS cache / queries
        </span>
        <span className="flex items-center gap-1.5 text-slate-300">
          <span className="w-2.5 h-2.5 rounded-full border-2 border-emerald-400" />
          DHCP / PPP active
        </span>
      </div>
    </div>
  );
}

function WorldConnectionMap({ countries }: { countries: GeoCountry[] }) {
  const activeCount = countries.filter((c) => c.countryCode !== 'LAN').length;
  return (
    <div className="relative rounded-lg bg-[#071020] border border-slate-800/80 overflow-hidden h-44 flex items-center justify-center">
      <svg viewBox="0 0 600 220" className="w-full h-full opacity-90">
        <path
          d="M55,55 Q95,40 135,58 L150,82 Q130,96 112,92 L95,112 L75,92 Z"
          fill="#163252"
        />
        <path
          d="M128,125 Q155,120 172,148 L160,185 Q142,205 130,175 Z"
          fill="#163252"
        />
        <path
          d="M270,48 Q315,38 350,52 L348,80 L300,82 L272,70 Z"
          fill="#163252"
        />
        <path
          d="M275,90 Q320,86 335,122 L318,175 Q292,185 280,145 Z"
          fill="#163252"
        />
        <path
          d="M352,50 Q445,35 510,70 L495,115 Q435,128 380,105 Z"
          fill="#163252"
        />
        <path
          d="M465,142 Q510,138 525,168 L495,182 Q468,174 465,142 Z"
          fill="#163252"
        />

        <circle cx="475" cy="112" r="4" fill="#34d399" />
        <path
          d="M475,112 Q380,40 295,62"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.4"
          strokeOpacity="0.85"
        />
        <path
          d="M475,112 Q320,10 110,70"
          fill="none"
          stroke="#34d399"
          strokeWidth="1.4"
          strokeOpacity="0.8"
        />
        <path
          d="M475,112 Q440,125 430,118"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1.4"
          strokeOpacity="0.9"
        />
        <path
          d="M475,112 Q350,150 150,155"
          fill="none"
          stroke="#38bdf8"
          strokeWidth="1"
          strokeOpacity="0.5"
          strokeDasharray="3 3"
        />
        <circle cx="295" cy="62" r="3" fill="#38bdf8" />
        <circle cx="110" cy="70" r="3" fill="#38bdf8" />
        <circle cx="430" cy="118" r="2.8" fill="#34d399" />
      </svg>
      <div className="absolute bottom-2 left-3 text-[10px] text-slate-400">
        Live GeoIP view • {activeCount} external countries detected
      </div>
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

  const [hideTunnels, setHideTunnels] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState('');
  const [selectedRouterId, setSelectedRouterId] = useState('');
  const [countries, setCountries] = useState<GeoCountry[]>([]);
  const [connections, setConnections] = useState<GeoConnection[]>([]);
  const [topDomains, setTopDomains] = useState<DnsDomainRow[]>([]);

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

  const fetchGeoDns = useCallback(async () => {
    if (!token) return;
    try {
      const params = new URLSearchParams();
      if (hideTunnels) params.set('hideTunnels', 'true');
      if (selectedCountry) params.set('country', selectedCountry);
      if (selectedRouterId) params.set('routerId', selectedRouterId);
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
  }, [token, hideTunnels, selectedCountry, selectedRouterId]);

  useEffect(() => {
    void fetchGeoDns();
  }, [fetchGeoDns]);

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

      es.onopen = () => setStreamStatus('LIVE');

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
          } else if (payload.type === 'tick' && payload.point) {
            const pt = payload.point;
            setBuckets((prev) => [
              ...prev.slice(-95),
              {
                id: `tick-${pt.routerId}-${pt.ts}`,
                routerId: pt.routerId,
                granularity: '1S',
                bucketStart: pt.ts,
                dhcpReqCount: Number(pt.dhcpReqCount || 0),
                dnsQueryCount: Number(pt.dnsQueryCount || 0),
                blockedCount: 0,
                avgLatencyMs: 0,
              },
            ]);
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
          } else if (
            payload.type === 'dns_update' &&
            Array.isArray(payload.topDomains)
          ) {
            setTopDomains(
              payload.topDomains.map(
                (
                  d: {
                    domain: string;
                    hits?: number;
                    queryCount?: number;
                    blockedCount?: number;
                  },
                  i: number
                ) => ({
                  id: `dns-${payload.routerId || 'r'}-${d.domain}-${i}`,
                  domain: d.domain,
                  queryCount: Number(d.queryCount ?? d.hits ?? 0),
                  blockedCount: Number(d.blockedCount ?? 0),
                })
              )
            );
          } else if (payload.type === 'geo_update') {
            if (
              Array.isArray(payload.connections) &&
              payload.connections.length > 0
            ) {
              const mapped: GeoConnection[] = payload.connections.map(
                (c: GeoConnection, i: number) => ({
                  ...c,
                  routerId: c.routerId || payload.routerId,
                  id:
                    c.id ||
                    `${payload.routerId || 'r'}-${c.srcIp}-${c.dstIp}-${c.protocol}-${c.port ?? 0}-${i}`,
                  hitCount: c.hitCount ?? 1,
                  router: c.router || {
                    id: payload.routerId,
                    name: payload.routerName,
                  },
                })
              );
              setConnections(mapped);
            }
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
  }, [token, fetchGeoDns]);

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

  const kpis = useMemo(() => {
    const dhcpSnaps = snapshots.filter((s) => s.sourceType === 'MIKROTIK_DHCP');
    const dnsSnaps = snapshots.filter((s) => s.sourceType === 'MIKROTIK_DNS');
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
    const dnsQpm =
      dnsSnaps.reduce((sum, s) => sum + Number(s.dnsQpm || 0), 0) ||
      dhcpSnaps.reduce((sum, s) => sum + Number(s.dnsQpm || 0), 0);
    const blocked24h = snapshots.reduce(
      (sum, s) => sum + Number(s.blocked24h || 0),
      0
    );
    const routersUp = routers.filter((r) => r.isOnline).length;
    const routersDown = Math.max(0, routers.length - routersUp);
    const latestBucket = buckets[buckets.length - 1];

    return {
      activeLeases,
      poolTotal,
      leaseUtilPct,
      dhcpReqRate: Number(latestBucket?.dhcpReqCount || activeLeases),
      dnsQpm,
      blocked24h,
      routersUp,
      routersDown,
      routersTotal: routers.length,
    };
  }, [snapshots, routers, buckets]);

  const subnets = useMemo(() => {
    const list: Array<{
      routerName: string;
      name: string;
      ranges: string;
      total: number;
    }> = [];
    for (const snap of snapshots) {
      for (const p of snap.payloadJson?.pools || []) {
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

  const filteredConnections = useMemo(() => {
    return connections.filter((c) => {
      if (hideTunnels && c.isTunnel) return false;
      if (selectedCountry && c.countryCode !== selectedCountry) return false;
      const rId = c.router?.id || c.routerId || '';
      if (selectedRouterId && rId !== selectedRouterId) return false;
      return true;
    });
  }, [connections, hideTunnels, selectedCountry, selectedRouterId]);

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
    <div className="min-h-screen bg-[#060d1b] text-slate-100">
      <div className="w-full p-3 md:p-5 space-y-4">
        <header className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-slate-800/80">
          <div>
            <h1 className="text-lg md:text-xl font-bold tracking-tight text-slate-100">
              SwifftNet Network Services
            </h1>
            <p className="text-[11px] text-slate-400">
              Sources: <span className="text-emerald-400">● MikroTik RouterOS</span> •{' '}
              <span className="text-sky-400">● DNS Cache</span> •{' '}
              <span className="text-indigo-400">● Firewall Connections</span>
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="px-3 py-1.5 text-xs bg-[#0b1528] border border-slate-700 rounded-lg text-slate-300 hover:border-sky-500 flex items-center gap-4"
            >
              <span>Search (IP, MAC, name, domain...)</span>
              <span className="px-1.5 py-0.5 rounded bg-slate-800 text-[10px] text-slate-400">
                Ctrl + K
              </span>
            </button>

            <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#0b1528] border border-slate-800 text-xs">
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
                  {formatTimeShort(lastPushAt)}
                </span>
              )}
            </div>
          </div>
        </header>

        <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
          <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-400">Active DHCP Leases</div>
            <div className="text-2xl font-bold text-slate-100 mt-1">
              {kpis.activeLeases}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              live from MikroTik
            </div>
          </div>

          <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-400">Lease Utilization</div>
            <div className="text-2xl font-bold text-sky-400 mt-1">
              {kpis.leaseUtilPct}%
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {kpis.activeLeases} of {kpis.poolTotal} addresses
            </div>
          </div>

          <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-400">DHCP / PPP Active</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {kpis.dhcpReqRate}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">current sample</div>
          </div>

          <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-400">DNS Cache Entries</div>
            <div className="text-2xl font-bold text-indigo-400 mt-1">
              {kpis.dnsQpm}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              MikroTik DNS cache
            </div>
          </div>

          <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-400">Blocked Queries (24h)</div>
            <div className="text-2xl font-bold text-rose-400 mt-1">
              {kpis.blocked24h}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              Firewall / DNS events
            </div>
          </div>

          <div className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-3.5">
            <div className="text-[11px] text-slate-400">Network Health</div>
            <div
              className={`text-2xl font-bold mt-1 ${
                kpis.routersDown > 0 ? 'text-amber-400' : 'text-emerald-400'
              }`}
            >
              {kpis.routersDown > 0 ? `${kpis.routersDown} down` : 'All up'}
            </div>
            <div className="text-[10px] text-slate-500 mt-1">
              {kpis.routersUp} of {kpis.routersTotal} routers up
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5">
            <ActivityChart buckets={buckets} />
          </div>

          <div className="xl:col-span-7 bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-100">
                Where Your Network Connects
              </h3>
              <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideTunnels}
                  onChange={(e) => setHideTunnels(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800"
                />
                Hide VPN/Tunnels
              </label>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              <div className="lg:col-span-7">
                <WorldConnectionMap countries={countries} />
              </div>

              <div className="lg:col-span-5 space-y-2.5">
                <div className="text-[11px] text-slate-400">Countries</div>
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
                        className={`px-2 py-0.5 rounded text-[11px] border transition ${
                          active
                            ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                            : 'bg-[#071020] border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {c.countryName} <span className="text-sky-400">{c.count}</span>
                      </button>
                    );
                  })}
                  {selectedCountry && (
                    <button
                      type="button"
                      onClick={() => setSelectedCountry('')}
                      className="px-2 py-0.5 rounded text-[11px] bg-slate-800 text-amber-300"
                    >
                      Clear ✕
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Dedicated Firewall Connections Card */}
        <section className="bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Firewall Connections
              </h3>
              <p className="text-[11px] text-slate-400">
                Showing {filteredConnections.length} of {connections.length} tracked connections
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={selectedRouterId}
                onChange={(e) => setSelectedRouterId(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[#071020] border border-slate-700 text-slate-200 text-xs"
              >
                <option value="">All routers</option>
                {routers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <label className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#071020] border border-slate-700 text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={hideTunnels}
                  onChange={(e) => setHideTunnels(e.target.checked)}
                  className="rounded border-slate-600 bg-slate-800"
                />
                Hide VPN/Tunnels
              </label>

              {(selectedCountry || selectedRouterId || hideTunnels) && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCountry('');
                    setSelectedRouterId('');
                    setHideTunnels(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-amber-300 hover:bg-slate-700"
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>

          <div className="max-h-72 overflow-auto border border-slate-800/80 rounded-lg">
            <table className="w-full text-left text-[11px]">
              <thead className="sticky top-0 bg-[#091224] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 px-3">When</th>
                  <th className="py-2 px-3">Router</th>
                  <th className="py-2 px-3">Source</th>
                  <th className="py-2 px-3">Destination</th>
                  <th className="py-2 px-3">Country</th>
                  <th className="py-2 px-3">Service / State</th>
                  <th className="py-2 px-3 text-right">Hits</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/50">
                {filteredConnections.map((c, idx) => (
                  <tr key={c.id || `${c.srcIp}-${c.dstIp}-${idx}`}>
                    <td className="py-1.5 px-3 text-slate-500 whitespace-nowrap">
                      {timeAgo(c.lastSeenAt)}
                    </td>
                    <td className="py-1.5 px-3 text-slate-300 whitespace-nowrap">
                      {c.router?.name || c.routerId || '—'}
                    </td>
                    <td className="py-1.5 px-3 font-mono text-slate-300 whitespace-nowrap">
                      {c.srcIp || '—'}
                    </td>
                    <td className="py-1.5 px-3 font-mono text-sky-300 whitespace-nowrap">
                      {c.dstIp}
                      {c.port ? `:${c.port}` : ''}
                    </td>
                    <td className="py-1.5 px-3 text-slate-200 whitespace-nowrap">
                      {c.countryCode}
                    </td>
                    <td className="py-1.5 px-3 text-slate-300 whitespace-nowrap">
                      {c.serviceLabel || c.protocol.toUpperCase()}
                      {c.tcpState ? ` (${c.tcpState})` : ''}
                      {c.isTunnel && (
                        <span className="ml-1.5 px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300 text-[9px]">
                          VPN
                        </span>
                      )}
                    </td>
                    <td className="py-1.5 px-3 text-right font-mono text-emerald-400 whitespace-nowrap">
                      {c.hitCount ?? 1}
                    </td>
                  </tr>
                ))}
                {filteredConnections.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="py-6 text-center text-slate-500"
                    >
                      Walang firewall connections na tumugma sa filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-5 bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-100">
                DNS Analytics (MikroTik Cache)
              </h3>
              <span className="text-[11px] text-emerald-400">
                {topDomains.length} domains
              </span>
            </div>

            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1 text-xs">
              {topDomains.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between gap-2 bg-[#071020] border border-slate-800/80 rounded-lg px-3 py-1.5"
                >
                  <span className="font-mono text-slate-200 truncate">
                    {d.domain}
                  </span>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-emerald-400 font-semibold">
                      {d.queryCount}
                    </span>
                    {d.blockedCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded bg-rose-500/15 text-rose-300 text-[10px]">
                        -{d.blockedCount}
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {topDomains.length === 0 && (
                <p className="text-xs text-slate-500 py-4 text-center">
                  Wala pang DNS cache records mula sa MikroTik.
                </p>
              )}
            </div>
          </div>

          <div className="xl:col-span-4 bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-slate-100">
                DHCP Lease Details
              </h3>
              <span className="text-[11px] text-slate-400">
                {filteredLeases.length} records
              </span>
            </div>
            <div className="max-h-56 overflow-auto">
              <table className="w-full text-left text-[11px]">
                <thead className="sticky top-0 bg-[#0b1528] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-1.5 pr-2">IP</th>
                    <th className="py-1.5 pr-2">MAC</th>
                    <th className="py-1.5 pr-2">Name</th>
                    <th className="py-1.5">State</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/50">
                  {filteredLeases.map((l) => (
                    <tr key={l.id}>
                      <td className="py-1.5 pr-2 font-mono text-emerald-300">
                        {l.ipAddress}
                      </td>
                      <td className="py-1.5 pr-2 font-mono text-slate-400">
                        {l.macAddress}
                      </td>
                      <td className="py-1.5 pr-2 text-slate-200">
                        {l.hostName || '—'}
                      </td>
                      <td className="py-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-200 text-[10px]">
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredLeases.length === 0 && (
                    <tr>
                      <td
                        colSpan={4}
                        className="py-6 text-center text-slate-500"
                      >
                        Walang DHCP lease records pa.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="xl:col-span-3 bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Subnet Utilization
            </h3>
            <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
              {subnets.map((s, idx) => (
                <div
                  key={`${s.routerName}-${s.name}-${idx}`}
                  className="bg-[#071020] border border-slate-800/80 rounded-lg p-2.5 text-xs"
                >
                  <div className="flex justify-between">
                    <span className="font-medium text-slate-200">{s.name}</span>
                    <span className="text-sky-400">{s.total} IPs</span>
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">
                    {s.routerName} • {s.ranges}
                  </div>
                </div>
              ))}
              {subnets.length === 0 && (
                <p className="text-xs text-slate-500">
                  Wala pang pool snapshot.
                </p>
              )}
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 xl:grid-cols-12 gap-4">
          <div className="xl:col-span-7 bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Security / Recent Events
            </h3>
            {securityEvents.length === 0 ? (
              <p className="text-xs text-slate-500">
                Walang recorded security alerts.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                {securityEvents.map((ev) => (
                  <div
                    key={ev.id}
                    className="text-xs bg-[#071020] border border-slate-800/80 rounded-lg p-2.5"
                  >
                    <div className="flex justify-between">
                      <span className="font-semibold text-amber-300">
                        {ev.eventType}
                      </span>
                      <span className="text-[10px] text-slate-500">
                        {formatTimeShort(ev.detectedAt)}
                      </span>
                    </div>
                    <div className="text-slate-300 mt-0.5 truncate">
                      {ev.target}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="xl:col-span-5 bg-[#0b1528]/90 border border-slate-700/60 rounded-xl p-4 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-100">
              Service Health
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {routers.map((r) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between text-xs bg-[#071020] border border-slate-800/80 rounded-lg px-3 py-2"
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-medium text-slate-200 truncate">
                      {r.name}
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {r.ipAddress}
                    </div>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded text-[10px] font-medium shrink-0 ${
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
          </div>
        </section>
      </div>

      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 flex items-start justify-center pt-20 p-4"
          onClick={() => setSearchOpen(false)}
        >
          <div
            className="w-full max-w-xl bg-[#0b1528] border border-slate-700 rounded-xl overflow-hidden shadow-2xl"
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