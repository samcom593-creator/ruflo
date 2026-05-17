import { parse } from "csv-parse/sync";
import { join } from "node:path";
import { DRAFTS_DIR, listFiles, readJson, readText, writeJson } from "../util/fs.js";
import type { Draft } from "../util/types.js";
import { recordPerformance } from "./abtest.js";
import { logger } from "../util/logger.js";

interface AnalyticsRow {
  draft_id: string;
  platform: string;
  posted_at: string;
  views: string;
  likes: string;
  clicks: string;
  attributed_sales: string;
  attributed_commission_usd: string;
}

const REQUIRED = [
  "draft_id",
  "platform",
  "posted_at",
  "views",
  "likes",
  "clicks",
  "attributed_sales",
  "attributed_commission_usd",
] as const;

export async function ingestAnalyticsCsv(path: string): Promise<{
  updated: number;
  notFound: number;
}> {
  const raw = await readText(path);
  const rows = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as AnalyticsRow[];

  if (rows.length === 0) return { updated: 0, notFound: 0 };
  const missing = REQUIRED.filter((c) => !(c in rows[0]));
  if (missing.length > 0) {
    throw new Error(
      `Analytics CSV missing required columns: ${missing.join(", ")}`,
    );
  }

  const byDraft = new Map<string, AnalyticsRow[]>();
  for (const r of rows) {
    const list = byDraft.get(r.draft_id) ?? [];
    list.push(r);
    byDraft.set(r.draft_id, list);
  }

  const draftIndex = await indexDrafts();
  let updated = 0;
  let notFound = 0;

  for (const [draftId, draftRows] of byDraft) {
    const path = draftIndex.get(draftId);
    if (!path) {
      notFound++;
      logger.warn(`Draft ${draftId} not found in drafts/`);
      continue;
    }
    const draft = await readJson<Draft>(path);
    const platforms = new Set(draftRows.map((r) => r.platform));
    const views: Record<string, number> = {};
    const likes: Record<string, number> = {};
    const clicks: Record<string, number> = {};
    let sales = 0;
    let commission = 0;
    let postedAt: string | undefined;

    for (const r of draftRows) {
      views[r.platform] = (views[r.platform] ?? 0) + Number(r.views);
      likes[r.platform] = (likes[r.platform] ?? 0) + Number(r.likes);
      clicks[r.platform] = (clicks[r.platform] ?? 0) + Number(r.clicks);
      sales += Number(r.attributed_sales);
      commission += Number(r.attributed_commission_usd);
      if (!postedAt || r.posted_at < postedAt) postedAt = r.posted_at;
    }

    draft.performance = {
      posted_at: postedAt,
      platform_views: views,
      platform_likes: likes,
      platform_clicks: clicks,
      attributed_sales: sales,
      attributed_revenue_usd: sales * draft.product.price_usd,
      attributed_commission_usd: commission,
      last_updated: new Date().toISOString(),
    };
    if (draft.status === "drafted" || draft.status === "approved") {
      draft.status = "posted";
    }
    await writeJson(path, draft);

    await recordPerformance(draft.script.hook_formula_id, {
      posts: platforms.size,
      total_views: Object.values(views).reduce((a, b) => a + b, 0),
      total_clicks: Object.values(clicks).reduce((a, b) => a + b, 0),
      total_sales: sales,
      total_commission_usd: commission,
    });
    updated++;
  }

  return { updated, notFound };
}

async function indexDrafts(): Promise<Map<string, string>> {
  const idx = new Map<string, string>();
  const days = await listFiles(DRAFTS_DIR);
  for (const d of days) {
    const dayDir = join(DRAFTS_DIR, d);
    const files = (await listFiles(dayDir)).filter((f) => f.endsWith(".json"));
    for (const f of files) {
      const path = join(dayDir, f);
      try {
        const draft = await readJson<Draft>(path);
        idx.set(draft.draft_id, path);
      } catch {
        continue;
      }
    }
  }
  return idx;
}
