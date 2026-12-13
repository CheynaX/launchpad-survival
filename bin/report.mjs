#!/usr/bin/env node
// Fetch a fresh snapshot and write data/snapshot.json + data/pools.csv.
// Keyless: GeckoTerminal (CoinGecko onchain) + Solana public RPC.
import { writeFile, mkdir } from 'node:fs/promises';
import { normalize, analyze, toCsv } from '../src/analyze.mjs';

const GT = 'https://api.geckoterminal.com/api/v2';
const RPC = 'https://api.mainnet-beta.solana.com';
const PAGES = Number(process.env.PAGES ?? 4);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function getJson(url, opts = {}) {
  const res = await fetch(url, { headers: { Accept: 'application/json' }, ...opts });
  if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`);
  return res.json();
}

// Mint account parse (82 bytes): mintAuthority COption 0..36, freeze 46..82.
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
function b58(bytes) {
  let zeros = 0; while (zeros < bytes.length && bytes[zeros] === 0) zeros++;
  const d = [0];
  for (let i = zeros; i < bytes.length; i++) {
    let carry = bytes[i];
    for (let j = 0; j < d.length; j++) { carry += d[j] << 8; d[j] = carry % 58; carry = (carry / 58) | 0; }
    while (carry) { d.push(carry % 58); carry = (carry / 58) | 0; }
  }
  let out = '1'.repeat(zeros);
  for (let i = d.length - 1; i >= 0; i--) out += B58[d[i]];
  return out;
}
export function parseMint(bytes) {
  if (!bytes || bytes.length < 82) return {};
  const opt = (off) => {
    const tag = bytes[off] | (bytes[off+1]<<8) | (bytes[off+2]<<16) | (bytes[off+3]<<24);
    return tag === 0 ? null : b58(bytes.slice(off+4, off+36));
  };
  return { mintAuthority: opt(0), freezeAuthority: opt(46) };
}

async function authorities(mints) {
  const out = new Map();
  const unique = [...new Set(mints.filter(Boolean))];
  for (let i = 0; i < unique.length; i += 100) {
    const batch = unique.slice(i, i + 100);
    const data = await getJson(RPC, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getMultipleAccounts', params: [batch, { encoding: 'base64' }] }),
    });
    (data?.result?.value ?? []).forEach((v, j) => {
      if (!v?.data?.[0]) { out.set(batch[j], {}); return; }
      out.set(batch[j], parseMint(Uint8Array.from(atob(v.data[0]), (c) => c.charCodeAt(0))));
    });
    await sleep(400);
  }
  return out;
}

const now = Date.now();
const byAddr = new Map();
for (let page = 1; page <= PAGES; page++) {
  let data;
  for (let attempt = 0; ; attempt++) {
    try { data = await getJson(`${GT}/networks/solana/new_pools?page=${page}`); break; }
    catch (e) { if (attempt >= 3 || !/429/.test(e.message)) throw e;
      console.log(`rate-limited, backing off ${20*(attempt+1)}s`); await sleep(20000*(attempt+1)); }
  }
  for (const p of data.data ?? []) if (!byAddr.has(p.attributes.address)) byAddr.set(p.attributes.address, p);
  console.log(`page ${page}: ${byAddr.size} pools`);
  await sleep(3000);
}
for (let page = 1; page <= 3; page++) {
  let data;
  for (let attempt = 0; ; attempt++) {
    try { data = await getJson(`${GT}/networks/solana/trending_pools?page=${page}`); break; }
    catch (e) { if (attempt >= 3 || !/429/.test(e.message)) throw e;
      console.log(`rate-limited, backing off ${20*(attempt+1)}s`); await sleep(20000*(attempt+1)); }
  }
  for (const p of data.data ?? []) if (!byAddr.has(p.attributes.address)) byAddr.set(p.attributes.address, p);
  console.log(`trending ${page}: ${byAddr.size} pools`);
  await sleep(3000);
}
const pools = [...byAddr.values()].map((p) => normalize(p, now)).filter((p) => p.ageH != null);
let rpcError = null;
try {
  const auth = await authorities(pools.map((p) => p.mint));
  for (const p of pools) Object.assign(p, auth.get(p.mint) ?? {});
} catch (e) { rpcError = String(e.message ?? e); }

const snapshot = {
  generatedAt: new Date(now).toISOString(),
  source: `${GT}/networks/solana/new_pools pages 1-${PAGES} + trending_pools pages 1-3`,
  authoritySource: `${RPC} getMultipleAccounts (mint account parse)`,
  rpcError,
  definitions: {
    alive: 'reserve >= $5,000 AND volume in last 1h >= $100',
    liquid: 'reserve >= $5,000',
    note: 'Cross-sectional snapshot: pools of different ages observed at one moment. Young pools come from new_pools; older cohorts come from trending_pools, so older buckets are survivors by construction (selection bias) — the contrast measures how rare survival is, not a longitudinal death rate.',
  },
  stats: analyze(pools),
  pools,
};
await mkdir(new URL('../data/', import.meta.url), { recursive: true });
await writeFile(new URL('../data/snapshot.json', import.meta.url), JSON.stringify(snapshot, null, 1));
await writeFile(new URL('../data/pools.csv', import.meta.url), toCsv(pools));
console.log(JSON.stringify(snapshot.stats, null, 1));
