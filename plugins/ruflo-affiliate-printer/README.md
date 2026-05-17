# ruflo-affiliate-printer

Faceless short-form affiliate content engine. Picks niches, ranks affiliate products, drafts 30–60s scripts with proven hook formulas, packages platform-specific captions/hashtags/titles for **TikTok Shop**, **YouTube Shorts**, and **Instagram Reels**, and tracks which drafts converted so the loop gets smarter.

## What this does (and doesn't)

**Does:**
- Scores TikTok Shop affiliate categories and picks the best niche to attack right now.
- Ranks a product CSV (exported from your TikTok Shop affiliate marketplace) by a composite score: commission value × sales velocity × trend signal ÷ competition.
- Generates 3 script variants per product using 50+ proven faceless hook formulas (Problem-Agitate-Solve, "POV", "Things I wish I knew", listicle, demo, etc.).
- Packages platform-specific output: TikTok caption + hashtags, YouTube Shorts title/description, Instagram Reels caption — all 9:16, 30–60s.
- Writes a daily draft queue to `drafts/YYYY-MM-DD/` plus a markdown report to `reports/YYYY-MM-DD.md` you skim in ~5 minutes.
- A/B-test orchestrator: rotates hook formulas across drafts and learns which patterns convert in your niche.
- Performance tracker: ingest your TikTok analytics CSV → updates each draft with views/clicks/sales → next loop biases toward winning patterns.
- Optional Claude API integration for richer LLM-driven script gen (falls back to templates if no key).

**Doesn't:**
- Post to TikTok/YouTube/Instagram for you (intentional — auto-posting gets accounts nuked, and your account is the asset).
- Render videos. Output is scripts + on-screen text + b-roll suggestions; you (or a separate render pipeline) turn it into video.
- Touch your bank/Mercury/payment processors. By design.
- Guarantee anything. It loads the dice in your favor by automating the boring 95% — winners still depend on product, timing, and persistence.

## Daily loop (the actual workflow)

1. **Bot**: scores niches → ranks today's top 5 products → drafts 15 scripts (3 variants × 5 products) → writes a `reports/YYYY-MM-DD.md` queue.
2. **You** (~5 min): skim the queue, approve the 5–10 you'll film/render, hit post.
3. **You** (~2 min, end of week): export TikTok analytics CSV, drop it in `data/analytics/`.
4. **Bot**: ingests analytics → updates score weights → tomorrow's drafts bias toward what worked.

Runs daily via GitHub Actions (`.github/workflows/affiliate-printer-daily.yml`) and opens a PR with the day's drafts.

## Install / run

```bash
cd plugins/ruflo-affiliate-printer/engine
npm install
npm run build

# Daily loop end-to-end
node dist/cli.js daily-loop

# Individual subcommands
node dist/cli.js niche-scan
node dist/cli.js product-rank --csv ../data/products/2026-05-17-tt-shop.csv
node dist/cli.js script-gen --product-id 1234
node dist/cli.js report --date 2026-05-17
node dist/cli.js ingest-analytics --csv ../data/analytics/tiktok-2026-05-17.csv
```

## Configuration

Optional env vars:
- `ANTHROPIC_API_KEY` — enables LLM-driven script generation. Without it, the engine falls back to template + hook-formula generation (still good, just less varied).
- `PRINTER_NICHE` — pin a specific niche (e.g. `beauty`, `home-gadgets`, `fitness`). Without it, the engine picks based on scoring.
- `PRINTER_PLATFORMS` — comma-separated, default `tiktok,youtube-shorts,instagram-reels`.
- `PRINTER_DRAFTS_PER_DAY` — default `15` (3 hooks × 5 products).

## Plugin surface

| Surface | Item | Purpose |
|---|---|---|
| Agents | `niche-scout` | Analyze category trends, pick best niche |
| Agents | `product-hunter` | Score affiliate products, surface winners |
| Agents | `script-writer` | Draft 3 hook variants per product |
| Agents | `performance-analyst` | Ingest analytics, weight what works |
| Commands | `/printer` | Top-level CLI: niche/rank/draft/report/loop |
| Skills | `printer-niche-scan` | Score niches |
| Skills | `printer-product-rank` | Rank a product CSV |
| Skills | `printer-script-gen` | Generate scripts for a product |
| Skills | `printer-daily-loop` | Full end-to-end daily run |
| Skills | `printer-report` | Read a day's draft queue as markdown |

## Safety notes

- The engine never posts anywhere on its own. There is no platform-posting code in this plugin by design.
- The engine never reads or writes financial accounts. There are no banking integrations.
- All output is human-readable files in `drafts/` and `reports/` — review before acting.

See [`docs/adrs/0001-affiliate-printer-contract.md`](docs/adrs/0001-affiliate-printer-contract.md) for the design contract.
