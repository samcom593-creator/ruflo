---
name: printer-daily-loop
description: Run the full daily pipeline — niche scan, product rank, script gen, draft + report writing — for the affiliate printer.
allowed-tools: Bash Read
argument-hint: "[--csv <path>] [--llm] [--date YYYY-MM-DD]"
---
Run the end-to-end daily content loop.

Steps:
1. Build engine if needed:
   ```bash
   cd plugins/ruflo-affiliate-printer/engine && [ -d dist ] || (npm install && npm run build)
   ```
2. Run the loop:
   ```bash
   node plugins/ruflo-affiliate-printer/engine/dist/cli.js daily-loop [--csv <path>] [--llm] [--date <iso>]
   ```
3. Verify outputs:
   ```bash
   ls plugins/ruflo-affiliate-printer/drafts/$(date -I)/
   ls plugins/ruflo-affiliate-printer/reports/$(date -I).md
   ```
4. Open `reports/$(date -I).md` and present:
   - The chosen niche + rationale.
   - The top 5 products.
   - 3 hook variants per product.
   - The recommended posting order.
   - Any yesterday's-learnings carried forward from `abtest-state.json`.

Failure modes:
- "No products matched niche after ranking": the CSV's categories don't intersect with the niche's category codes. Either widen the CSV or run with a different `PRINTER_NICHE`.
- "CSV missing required columns": the affiliate marketplace export changed schema; map the columns and re-export.

Default cadence: once per day, ideally early morning so drafts are ready for filming/posting that afternoon. GitHub Actions cron handles this automatically (see `.github/workflows/affiliate-printer-daily.yml`).
