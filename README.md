# Launchpad Survival Report

**▶ Live report:** https://cheynax.github.io/launchpad-survival/ · **🎬 Demo video (24s):** https://cheynax.github.io/launchpad-survival/docs/launchpad-survival-demo.mp4

**128 pools sampled · 49.2% alive · median liquidity $7,029 · 95.3% mint & freeze revoked · 0–1h cohort only 11.8% alive** (frozen snapshot, 13 Dec 2026, reproducible from `data/`).

A data story about how long new Solana pools live, built from CoinGecko's
onchain surface (GeckoTerminal) plus on-chain mint/freeze authority checks.

![Report](docs/screenshots/report-top.png)

## Headline findings (snapshot 2026-12-13, n=128)

- Only **11.8%** of pools under 1 hour old are "alive" (≥$5,000 liquidity and
  ≥$100 traded in the last hour); median liquidity of a newborn pool is ~$1,290.
- **95.3%** of sampled tokens have both mint and freeze authority revoked —
  revocation is now table stakes, not a differentiator.
- Liquidity is winner-take-most: the top 10 pools hold **69.1%** of sampled
  liquidity, the top 25 hold **93.5%**.
- Older cohorts (from `trending_pools`) are survivors by construction — the
  report states this selection bias explicitly instead of hiding it.

Every figure on the site is recomputed in the browser from the committed
dataset (`data/snapshot.json` / `data/pools.csv`), so readers can audit or
re-derive each number.

## Reproduce

```bash
node bin/report.mjs   # fresh snapshot (keyless, rate-limit aware)
node --test           # 8 tests
# serve statically, e.g. GitHub Pages from repo root
```

Zero runtime dependencies. Data: GeckoTerminal `new_pools` + `trending_pools`
(CoinGecko onchain), Solana RPC `getMultipleAccounts` mint-account parse for
authority. Not financial advice.

Built solo during the Superteam Long Tail hackathon window
(Analytics, Data & Media track). Different project from my Trading
(Launch Radar), AI Agents (PoolScout) and Consumer (SafeSwap) entries —
one project, one track.
