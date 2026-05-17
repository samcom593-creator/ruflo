---
name: printer-product-rank
description: Rank affiliate products from a CSV by composite score (commission × velocity × trend ÷ competition).
allowed-tools: Bash Read
argument-hint: "[--csv <path>] [--top <n>]"
---
Rank affiliate products by money-printing potential.

Steps:
1. Parse `--csv <path>` and `--top <n>` from `$ARGUMENTS`. Default `--top 10`.
2. If no `--csv`, auto-select the newest CSV in `plugins/ruflo-affiliate-printer/engine/data/products/`; if none, fall back to `engine/data/sample-products.csv` and warn the user to export a real one from TikTok Shop affiliate marketplace.
3. Run:
   ```bash
   node plugins/ruflo-affiliate-printer/engine/dist/cli.js product-rank --csv <path> --top <n>
   ```
4. Read the top 5 and flag:
   - `commission_value_per_sale < $1` → "thin margin, skip unless volume justifies".
   - `competitors_30d > 2000` → "saturated, hook will need to be exceptional".
   - `views_per_sale > 1000` → "viral but not converting — could be wrong audience".
5. Recommend the 3-5 to draft today.

Required CSV columns: `product_id, name, category, price_usd, commission_pct, sales_30d, est_views_30d, competitors_30d, affiliate_url`.

Guardrails:
- Never recommend products from blocked niches (see `engine/data/blocklist.json` if present).
- Never invent CSV columns — fail loudly if columns are missing.
