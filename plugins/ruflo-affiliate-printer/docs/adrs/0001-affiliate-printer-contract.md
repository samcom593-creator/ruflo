# ADR 0001 — ruflo-affiliate-printer Contract

**Status:** Accepted
**Date:** 2026-05-17

## Context

The user wants a near-zero-touch faceless content engine that drives affiliate revenue via TikTok Shop (primary), YouTube Shorts, and Instagram Reels. The system should run on a daily cron, output drafts the user reviews in ~5 minutes, and learn from real performance to bias future drafts toward what converts.

## Decision

Build a self-contained Ruflo plugin (`ruflo-affiliate-printer`) with:

1. **Six-stage pipeline:**
   1. Niche scoring (`niche/scorer.ts`).
   2. Product loading + ranking (`products/loader.ts` + `products/scorer.ts`).
   3. Hook formula selection with performance bias (`content/hooks.ts`).
   4. Script generation, optionally LLM-driven (`content/script.ts` + `llm/claude.ts`).
   5. Platform packaging — TikTok, YouTube Shorts, Instagram Reels (`platforms/*.ts`).
   6. Persistence — JSON drafts per row + markdown daily report (`pipeline.ts`).
2. **Feedback loop:** analytics CSV ingest → per-hook stats → bias weights on next draft cycle (`tracking/abtest.ts`, `tracking/dashboard.ts`).
3. **Surface area matching existing ruflo conventions:** `.claude-plugin/plugin.json`, `agents/`, `commands/`, `skills/`.
4. **GitHub Actions cron:** runs `daily-loop` daily at 13:00 UTC, opens a PR with the new drafts + report.

## Hard constraints

- **No autonomous posting.** The plugin generates drafts only. The user posts.
- **No financial-account access.** No bank, no payment processor, no card. By design.
- **No medical/financial/income claims.** Enforced in agent prompts and script generator guidance.
- **Fail loud on schema mismatch.** Required CSV columns are checked; missing columns abort the run.
- **Deterministic by default.** Template mode produces stable output for a given seed; LLM mode is opt-in.

## Score formulas (frozen for v0.1)

```
NICHE composite =
  commissionScore     * 0.20 +
  viralityScore       * 0.20 +
  demoFriendliness    * 0.20 +
  (10 - competition)  * 0.15 +
  (10 - regRisk)      * 0.10 +
  (10 - contentDiff)  * 0.15

PRODUCT composite =
  (price * commission_pct / 100)
  * log10(sales_30d + 1)
  * (log10(views_30d + 1) / log10(views_per_sale or 10))
  / log10(competitors_30d + 10)

HOOK bias =
  clamp((cpm_per_hook - avg_cpm) / avg_cpm, -0.5, 2.0)
  where cpm = commission$ / (views/1000)
  Requires >= 3 posts of that hook before counting.
```

## Out of scope (v0.1)

- Live TikTok Shop affiliate marketplace API integration (manual CSV export for now).
- Video rendering (ffmpeg/TTS) — scripts + on-screen text + b-roll suggestions only.
- Direct posting to platforms.
- Multi-account orchestration (single account per platform).
- Cross-account ad-spend orchestration.

## In scope for v0.2

- Live marketplace data via browser MCP (when user moves to local Claude Code).
- Cross-account A/B testing.
- TTS + ffmpeg render pipeline producing the actual 30-60s MP4.
- Optional Discord/Slack notification when the daily PR opens.

## Rollback

Plugin is fully self-contained in `plugins/ruflo-affiliate-printer/`. To remove: delete the directory and the GitHub Actions workflow. No other ruflo modules depend on it.
