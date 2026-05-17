---
name: printer
description: Faceless affiliate content engine — niche/product scoring, script generation, daily draft queue, and performance ingest for TikTok Shop, YouTube Shorts, Instagram Reels.
---
$ARGUMENTS
Manage the affiliate content engine. Parse subcommand from $ARGUMENTS.

Usage: `/printer <subcommand> [flags]`

Subcommands:
- `daily-loop [--csv <path>] [--llm] [--date YYYY-MM-DD]` — End-to-end run: niche scan → product rank → script gen → write `drafts/YYYY-MM-DD/` + `reports/YYYY-MM-DD.md`.
- `niche-scan` — Print niches ranked by composite score.
- `product-rank [--csv <path>] [--top <n>]` — Rank products from a CSV.
- `script-gen <product_id> [--hooks <id,id,id>]` — Generate scripts for a specific product (delegates to `daily-loop` with a filtered CSV).
- `report [--date YYYY-MM-DD]` — Open the day's draft queue report.
- `ingest-analytics --csv <path>` — Update drafts with TT/YT/IG performance data.
- `abtest-summary` — Print hook-formula performance summary.
- `status` — One-line health summary (last loop date, draft count, last analytics ingest).

### Examples

```bash
# Fresh start (no CSV yet → uses sample-products.csv)
/printer daily-loop

# Real run with TT Shop affiliate marketplace export
/printer daily-loop --csv plugins/ruflo-affiliate-printer/engine/data/products/2026-05-17-tt-shop.csv --llm

# Inspect today's queue
/printer report

# After exporting analytics from TikTok
/printer ingest-analytics --csv plugins/ruflo-affiliate-printer/engine/data/analytics/tiktok-2026-05-17.csv
/printer abtest-summary
```

### Workflow tips

1. Run `daily-loop` once per day (GitHub Actions cron does this automatically — see `.github/workflows/affiliate-printer-daily.yml`).
2. Skim `reports/YYYY-MM-DD.md`, approve 5-10 drafts, render them, post.
3. End of week: drop analytics CSV in `engine/data/analytics/`, run `ingest-analytics` + `abtest-summary`. Tomorrow's drafts auto-bias toward what worked.

### Build / first run

```bash
cd plugins/ruflo-affiliate-printer/engine
npm install
npm run build
node dist/cli.js daily-loop
```
