---
name: printer-script-gen
description: Generate 3 faceless short-form scripts per product, rotated across hook formulas, packaged for TikTok / YouTube Shorts / Instagram Reels.
allowed-tools: Bash Read Write
argument-hint: "[--product-id <id>] [--hooks <id,id,id>] [--llm]"
---
Generate faceless scripts for one or more products.

Steps:
1. Parse args from `$ARGUMENTS`:
   - `--product-id <id>` — filter to a single product.
   - `--hooks <id,id,id>` — pin specific hook formulas.
   - `--llm` — request LLM-driven generation (requires `ANTHROPIC_API_KEY`).
2. Pre-flight:
   ```bash
   cd plugins/ruflo-affiliate-printer/engine && [ -d dist ] || npm run build
   ```
3. If `--product-id` set, write a one-row CSV to `engine/data/products/_filter-<product_id>.csv` and pass it via `--csv`. Otherwise let the engine pick the newest CSV.
4. Run:
   ```bash
   node plugins/ruflo-affiliate-printer/engine/dist/cli.js daily-loop --csv <path> [--llm]
   ```
5. Drafts land in `drafts/YYYY-MM-DD/` and the report in `reports/YYYY-MM-DD.md`. Read the report and present:
   - For each script: hook, body, CTA, on-screen text, b-roll list.
   - Platform-specific captions/hashtags/title where applicable.

Output rules:
- Never hallucinate product features. If the CSV doesn't say it, don't claim it.
- Never write hashtags into the spoken/text script — those belong in platform packages.
- Never make medical, financial, or "guaranteed result" claims.

If `--llm` fails (e.g., no API key, network error), fall back to template mode without prompting the user.
