---
name: printer-niche-scan
description: Score TikTok Shop affiliate niches and recommend the best one to attack right now.
allowed-tools: Bash Read
argument-hint: "[--pin <niche_id>]"
---
Score and recommend an affiliate niche for faceless short-form content.

Steps:
1. Ensure the engine is built:
   ```bash
   cd plugins/ruflo-affiliate-printer/engine && [ -d dist ] || npm run build
   ```
2. Run the scan:
   ```bash
   node plugins/ruflo-affiliate-printer/engine/dist/cli.js niche-scan
   ```
3. Read `plugins/ruflo-affiliate-printer/engine/data/niches.json` for context on each niche's notes.
4. Output:
   - **Recommended niche:** `<id>` (`<label>`) — composite `<score>`.
   - **Why:** reference top 2 contributing factors.
   - **Risk:** the lowest contributor (e.g., "competition density is 9 — saturated").
   - **Alternate:** runner-up `id`.
5. If `$ARGUMENTS` contains `--pin <id>`, persist the choice by setting `PRINTER_NICHE` in the workflow env (note for the user — do not edit secrets yourself).

Guardrails:
- Never recommend `supplements` for v1.
- If the top niche has `competitionDensity >= 9`, prefer the niche with the next-best composite that has `competitionDensity < 8`.
