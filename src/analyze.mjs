// Launchpad Survival Report — analysis core.
// Pure functions over a pool snapshot; every published number is computed
// here from the committed dataset, never hand-typed.

export const AGE_BUCKETS = [
  { id: '0-1h', label: '0–1 hour', maxH: 1 },
  { id: '1-6h', label: '1–6 hours', maxH: 6 },
  { id: '6-24h', label: '6–24 hours', maxH: 24 },
  { id: '1-3d', label: '1–3 days', maxH: 72 },
  { id: '3d+', label: '3+ days', maxH: Infinity },
];

export function bucketOf(ageH) {
  return AGE_BUCKETS.find((b) => ageH <= b.maxH) ?? AGE_BUCKETS.at(-1);
}

/** "Alive" = still holds meaningful liquidity AND traded in the last hour. */
export function isAlive(p, { minReserve = 5000, minVol1h = 100 } = {}) {
  return (p.reserveUsd ?? 0) >= minReserve && (p.volumeH1 ?? 0) >= minVol1h;
}
/** "Liquid" = reserve alone clears the bar, regardless of recent trading. */
export function isLiquid(p, minReserve = 5000) {
  return (p.reserveUsd ?? 0) >= minReserve;
}

export const median = (xs) => {
  const s = [...xs].filter(Number.isFinite).sort((a, b) => a - b);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
export const pct = (n, d) => (d ? Math.round((1000 * n) / d) / 10 : null);

function groupStats(pools) {
  const n = pools.length;
  return {
    n,
    alive: pools.filter((p) => isAlive(p)).length,
    alivePct: pct(pools.filter((p) => isAlive(p)).length, n),
    liquidPct: pct(pools.filter((p) => isLiquid(p)).length, n),
    medianReserve: median(pools.map((p) => p.reserveUsd)),
    medianVol24: median(pools.map((p) => p.volumeH24)),
    medianAgeH: median(pools.map((p) => p.ageH)),
  };
}

export function analyze(pools) {
  const byAge = AGE_BUCKETS.map((b) => ({
    ...b, ...groupStats(pools.filter((p) => bucketOf(p.ageH).id === b.id)),
  })).filter((b) => b.n > 0);

  const known = pools.filter((p) => p.mintAuthority !== undefined && p.freezeAuthority !== undefined);
  const revoked = known.filter((p) => !p.mintAuthority && !p.freezeAuthority);
  const live = known.filter((p) => p.mintAuthority || p.freezeAuthority);
  const byAuthority = {
    known: known.length,
    revoked: { ...groupStats(revoked), sharePct: pct(revoked.length, known.length) },
    live: { ...groupStats(live), sharePct: pct(live.length, known.length) },
    mintLivePct: pct(known.filter((p) => p.mintAuthority).length, known.length),
    freezeLivePct: pct(known.filter((p) => p.freezeAuthority).length, known.length),
  };

  // Reserve distribution — how concentrated is surviving liquidity?
  const reserves = pools.map((p) => p.reserveUsd ?? 0).sort((a, b) => b - a);
  const totalReserve = reserves.reduce((a, b) => a + b, 0);
  const topShare = (k) => pct(reserves.slice(0, k).reduce((a, b) => a + b, 0), totalReserve);

  // Price outcome where 24h change exists (older pools only — stated in report).
  const withChange = pools.filter((p) => Number.isFinite(p.changeH24) && p.ageH >= 20);
  const price = {
    n: withChange.length,
    down50Pct: pct(withChange.filter((p) => p.changeH24 <= -50).length, withChange.length),
    down90Pct: pct(withChange.filter((p) => p.changeH24 <= -90).length, withChange.length),
    upPct: pct(withChange.filter((p) => p.changeH24 > 0).length, withChange.length),
    medianChange: median(withChange.map((p) => p.changeH24)),
  };

  const survivors = [...pools].filter((p) => isAlive(p))
    .sort((a, b) => (b.reserveUsd ?? 0) - (a.reserveUsd ?? 0)).slice(0, 10);

  return {
    total: pools.length,
    overall: groupStats(pools),
    byAge, byAuthority, price,
    reserveConcentration: { totalReserve, top10Pct: topShare(10), top25Pct: topShare(25) },
    survivors: survivors.map((p) => ({
      name: p.name, ageH: Math.round(p.ageH * 10) / 10, reserveUsd: Math.round(p.reserveUsd),
      volumeH24: Math.round(p.volumeH24 ?? 0), url: p.url,
      authorityRevoked: p.mintAuthority === null && p.freezeAuthority === null,
    })),
  };
}

export function normalize(raw, now = Date.now()) {
  const a = raw.attributes ?? {};
  const mint = raw.relationships?.base_token?.data?.id?.replace(/^solana_/, '') ?? null;
  const created = a.pool_created_at ? Date.parse(a.pool_created_at) : null;
  const num = (v) => (v == null || v === '' ? null : Number(v));
  return {
    name: a.name ?? 'unknown',
    address: a.address,
    mint,
    createdAt: a.pool_created_at ?? null,
    ageH: created ? Math.max(0, (now - created) / 3.6e6) : null,
    reserveUsd: num(a.reserve_in_usd),
    fdvUsd: num(a.fdv_usd),
    volumeH1: num(a.volume_usd?.h1),
    volumeH24: num(a.volume_usd?.h24),
    changeH24: num(a.price_change_percentage?.h24),
    buysH24: a.transactions?.h24?.buys ?? null,
    sellsH24: a.transactions?.h24?.sells ?? null,
    tradersH24: a.transactions?.h24?.unique_traders ?? null,
    url: `https://www.geckoterminal.com/solana/pools/${a.address}`,
  };
}

export function toCsv(pools) {
  const cols = ['name','address','mint','createdAt','ageH','reserveUsd','fdvUsd','volumeH1','volumeH24','changeH24','buysH24','sellsH24','tradersH24','mintAuthority','freezeAuthority','alive','url'];
  const esc = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? `"${String(v).replaceAll('"','""')}"` : String(v));
  const rows = pools.map((p) => cols.map((c) =>
    c === 'alive' ? isAlive(p) : c === 'ageH' ? Math.round(p.ageH * 100) / 100 : p[c]).map(esc).join(','));
  return [cols.join(','), ...rows].join('\n') + '\n';
}
