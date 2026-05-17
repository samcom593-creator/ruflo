import { join } from "node:path";
import { ENGINE_ROOT, fileExists, readJson, writeJson } from "../util/fs.js";
import { logger } from "../util/logger.js";

interface HookStats {
  posts: number;
  total_views: number;
  total_clicks: number;
  total_sales: number;
  total_commission_usd: number;
}

interface AbTestState {
  _meta: { updated: string };
  hook_stats: Record<string, HookStats>;
}

const STATE_PATH = join(ENGINE_ROOT, "data", "abtest-state.json");

async function loadState(): Promise<AbTestState> {
  if (await fileExists(STATE_PATH)) {
    return readJson<AbTestState>(STATE_PATH);
  }
  return { _meta: { updated: new Date().toISOString() }, hook_stats: {} };
}

async function saveState(state: AbTestState): Promise<void> {
  state._meta.updated = new Date().toISOString();
  await writeJson(STATE_PATH, state);
}

export async function recordPerformance(
  hookFormulaId: string,
  metrics: Partial<HookStats>,
): Promise<void> {
  const state = await loadState();
  const cur = state.hook_stats[hookFormulaId] ?? {
    posts: 0,
    total_views: 0,
    total_clicks: 0,
    total_sales: 0,
    total_commission_usd: 0,
  };
  state.hook_stats[hookFormulaId] = {
    posts: cur.posts + (metrics.posts ?? 0),
    total_views: cur.total_views + (metrics.total_views ?? 0),
    total_clicks: cur.total_clicks + (metrics.total_clicks ?? 0),
    total_sales: cur.total_sales + (metrics.total_sales ?? 0),
    total_commission_usd:
      cur.total_commission_usd + (metrics.total_commission_usd ?? 0),
  };
  await saveState(state);
}

export async function getPerformanceBias(): Promise<Record<string, number>> {
  const state = await loadState();
  const bias: Record<string, number> = {};
  const ids = Object.keys(state.hook_stats);
  if (ids.length === 0) return bias;

  let baseline = 0;
  let count = 0;
  for (const id of ids) {
    const s = state.hook_stats[id];
    if (s.posts >= 3) {
      const cpm = s.total_commission_usd / Math.max(s.total_views / 1000, 1);
      baseline += cpm;
      count++;
    }
  }
  const avg = count > 0 ? baseline / count : 0;

  for (const id of ids) {
    const s = state.hook_stats[id];
    if (s.posts < 3) continue;
    const cpm = s.total_commission_usd / Math.max(s.total_views / 1000, 1);
    if (avg > 0) {
      bias[id] = Math.max(-0.5, Math.min(2, (cpm - avg) / avg));
    }
  }
  return bias;
}

export async function summarize(): Promise<string> {
  const state = await loadState();
  const rows = Object.entries(state.hook_stats)
    .map(([id, s]) => {
      const ctr = s.total_views > 0 ? (s.total_clicks / s.total_views) * 100 : 0;
      const cvr = s.total_clicks > 0 ? (s.total_sales / s.total_clicks) * 100 : 0;
      return { id, ...s, ctr, cvr };
    })
    .sort((a, b) => b.total_commission_usd - a.total_commission_usd);

  if (rows.length === 0) {
    logger.info("A/B test state empty. Ingest analytics to populate.");
    return "No data yet.";
  }
  const lines = rows.map(
    (r) =>
      `${r.id}: posts=${r.posts}, views=${r.total_views}, ctr=${r.ctr.toFixed(2)}%, cvr=${r.cvr.toFixed(2)}%, $${r.total_commission_usd.toFixed(2)}`,
  );
  return lines.join("\n");
}
