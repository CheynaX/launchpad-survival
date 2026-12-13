# Superteam submission packet — Launchpad Survival Report (Analytics, Data & Media)

Deadline: **16 Dec 2026 06:59 WIB** · Listing:
https://superteam.fun/earn/listing/long-tail-analytics-data-and-media-with-coingecko-data/
Prizes: $3,000 / $2,000 / $1,250 USDC + CoinGecko API plans.

## Form answers (paste-ready)

**Project title (pitch style):**
Launchpad Survival Report — a data story sampling 128 Solana pools from
CoinGecko to measure how many newborn pools stay alive, whether revoking
mint/freeze authority correlates with survival, and how concentrated
liquidity becomes; every number recomputed in-browser from a downloadable
dataset.

**Live app:** <GitHub Pages URL after deploy — parent browser step>
**GitHub repo:** https://github.com/CheynaX/launchpad-survival <create — parent>
**Video demo:** docs/launchpad-survival-demo.mp4 (24s, captioned) <upload unlisted YouTube>

**How CoinGecko API is used:**
CoinGecko's onchain surface (GeckoTerminal) is the dataset: new_pools
(pages 1–4, the launch firehose) plus trending_pools (pages 1–3, older
cohorts) on Solana — pool age, reserve/liquidity, FDV, 1h/24h volume,
24h price change and trader counts for 128 pools. Survival rates, age
cohorts, liquidity concentration and price outcomes are all computed from
that payload; the raw snapshot (JSON + CSV) is committed and downloadable,
and the page recomputes every figure from it in the reader's browser.

**How Solana is used:**
For every sampled pool, the base token's mint account is batch-read via
Solana mainnet RPC getMultipleAccounts and the 82-byte layout parsed to
determine mint and freeze authority, enabling the report's authority-vs-
survival analysis (95.3% revoked both; alive rate compared across groups
with the correlation-vs-causation caveat stated).

**Anything else:**
Built solo during the hackathon window. Read-oriented research report, not
a trading tool: headline findings (11.8% of sub-1-hour pools alive, median
newborn liquidity ~$1,290, top-10 pools holding 69.1% of sampled liquidity),
methodology and selection-bias limits stated openly, zero dependencies,
no API key, 8 unit tests, reproducible via `node bin/report.mjs`. This is a
different project from my Trading (Long-Tail Launch Radar), AI Agents
(PoolScout Agent) and Consumer (SafeSwap Check) entries — one project,
one track.

**Team members' X handles:** @beHa36
**Tweet Link:** (leave blank — X suspended)

## Parent browser steps

1. Create public repo `CheynaX/launchpad-survival`, upload all files
   (index.html, src/, bin/, test/, data/, docs/, README, package.json,
   LICENSE, .gitignore — create .gitignore via UI if dotfile upload fails).
2. Enable GitHub Pages main/root → https://cheynax.github.io/launchpad-survival/
   verify 200 + figures render.
3. Upload docs/launchpad-survival-demo.mp4 to YouTube unlisted (cryptopely);
   fallback GitHub blob link.
4. Submit Analytics form before 16 Dec 06:59 WIB from BosBao
   (hackathon, no credits). Do not post to X.
