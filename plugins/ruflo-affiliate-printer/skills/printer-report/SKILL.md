---
name: printer-report
description: Read and present a day's draft queue report from reports/YYYY-MM-DD.md.
allowed-tools: Read Bash
argument-hint: "[--date YYYY-MM-DD]"
---
Surface the day's draft queue so the user can approve, render, and post.

Steps:
1. Parse `--date` from `$ARGUMENTS`; default to today (`date -I`).
2. Read `plugins/ruflo-affiliate-printer/reports/<date>.md`.
3. If the file doesn't exist, suggest running `/printer daily-loop` first.
4. Present:
   - Niche pick + composite score.
   - Top 5 products with prices and commissions.
   - For each of the top 3 drafts (recommended posting order):
     - Hook, body, CTA.
     - First on-screen text beat.
     - Platform list and primary caption.
5. If the user asks to "approve" drafts, ask which `draft_id`s and offer to flip their `status` to `approved` in the corresponding JSON files.

Guardrails:
- Never auto-flip drafts to `posted` — only the user (or `ingest-analytics`) does that.
- Never delete draft JSONs.
