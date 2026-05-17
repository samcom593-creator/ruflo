#!/usr/bin/env bash
set -euo pipefail

# Smoke test for ruflo-affiliate-printer
# - Installs engine deps
# - Builds TypeScript
# - Runs niche-scan, product-rank, daily-loop against sample data
# - Asserts drafts and report files exist

PLUGIN_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENGINE="$PLUGIN_ROOT/engine"

echo "[smoke] plugin root: $PLUGIN_ROOT"
echo "[smoke] engine:      $ENGINE"

cd "$ENGINE"

if [ ! -d node_modules ]; then
  echo "[smoke] installing deps..."
  npm install --silent
fi

echo "[smoke] building..."
npm run build --silent

echo "[smoke] === niche-scan ==="
node dist/cli.js niche-scan | head -5

echo "[smoke] === product-rank (sample) ==="
node dist/cli.js product-rank --top 5

DATE="$(date -I)"
echo "[smoke] === daily-loop (date=$DATE) ==="
node dist/cli.js daily-loop --date "$DATE"

DRAFTS_DIR="$PLUGIN_ROOT/drafts/$DATE"
REPORT="$PLUGIN_ROOT/reports/$DATE.md"

echo "[smoke] verifying outputs..."
if [ ! -d "$DRAFTS_DIR" ]; then
  echo "[smoke] FAIL: drafts dir missing: $DRAFTS_DIR"
  exit 1
fi
DRAFT_COUNT=$(find "$DRAFTS_DIR" -name "*.json" | wc -l | tr -d ' ')
if [ "$DRAFT_COUNT" -lt 3 ]; then
  echo "[smoke] FAIL: expected >=3 drafts, found $DRAFT_COUNT"
  exit 1
fi
if [ ! -f "$REPORT" ]; then
  echo "[smoke] FAIL: report missing: $REPORT"
  exit 1
fi

echo "[smoke] OK — $DRAFT_COUNT drafts, report at $REPORT"
