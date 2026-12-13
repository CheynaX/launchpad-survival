import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyze, isAlive, bucketOf, median, normalize, toCsv } from '../src/analyze.mjs';

const pool = (over = {}) => ({
  name: 'X / SOL', address: 'A', mint: 'M', ageH: 2, reserveUsd: 20000,
  volumeH1: 500, volumeH24: 5000, changeH24: -60,
  mintAuthority: null, freezeAuthority: null, url: 'u', ...over,
});

test('alive needs reserve and recent volume', () => {
  assert.equal(isAlive(pool()), true);
  assert.equal(isAlive(pool({ reserveUsd: 100 })), false);
  assert.equal(isAlive(pool({ volumeH1: 0 })), false);
});
test('age buckets', () => {
  assert.equal(bucketOf(0.5).id, '0-1h');
  assert.equal(bucketOf(30).id, '1-3d');
  assert.equal(bucketOf(500).id, '3d+');
});
test('median', () => { assert.equal(median([1, 3, 2]), 2); assert.equal(median([]), null); });
test('analyze authority split', () => {
  const s = analyze([pool(), pool({ mintAuthority: 'Auth' }), pool({ reserveUsd: 10, volumeH1: 0 })]);
  assert.equal(s.total, 3);
  assert.equal(s.byAuthority.revoked.n, 2);
  assert.equal(s.byAuthority.live.n, 1);
  assert.equal(s.overall.alive, 2);
});
test('unknown authority excluded from authority stats', () => {
  const s = analyze([pool({ mintAuthority: undefined, freezeAuthority: undefined })]);
  assert.equal(s.byAuthority.known, 0);
});
test('normalize maps GeckoTerminal shape', () => {
  const now = Date.parse('2026-12-13T12:00:00Z');
  const p = normalize({ attributes: { name: 'A / SOL', address: 'P', pool_created_at: '2026-12-13T06:00:00Z', reserve_in_usd: '1234.5', volume_usd: { h1: '10', h24: '99' }, price_change_percentage: { h24: '-5' } }, relationships: { base_token: { data: { id: 'solana_MINT' } } } }, now);
  assert.equal(p.mint, 'MINT'); assert.equal(p.ageH, 6); assert.equal(p.reserveUsd, 1234.5);
});
test('csv header + quoting', () => {
  const csv = toCsv([pool({ name: 'A, B / SOL' })]);
  assert.match(csv, /^name,address/); assert.match(csv, /"A, B \/ SOL"/);
});
test('price stats only older pools', () => {
  const s = analyze([pool({ ageH: 30, changeH24: -95 }), pool({ ageH: 1, changeH24: 500 })]);
  assert.equal(s.price.n, 1); assert.equal(s.price.down90Pct, 100);
});
