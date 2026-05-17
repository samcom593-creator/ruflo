import { join } from "node:path";
import { DRAFTS_DIR, REPORTS_DIR, todayIso, writeJson, writeText } from "./util/fs.js";
import { pickPrimaryNiche, rankNiches } from "./niche/scorer.js";
import { loadLatestProducts } from "./products/loader.js";
import { rankProductsForNiche } from "./products/scorer.js";
import { loadHookFormulas, pickHooksForProduct } from "./content/hooks.js";
import { generateScript } from "./content/script.js";
import { packageForTikTok } from "./platforms/tiktok.js";
import { packageForYouTubeShorts } from "./platforms/youtube-shorts.js";
import { packageForInstagramReels } from "./platforms/instagram-reels.js";
import type { DailyReport, Draft, PlatformPackage, Script } from "./util/types.js";
import { logger } from "./util/logger.js";
import { getPerformanceBias } from "./tracking/abtest.js";

export interface DailyLoopOptions {
  csvPath?: string;
  productsPerDay?: number;
  hooksPerProduct?: number;
  platforms?: ("tiktok" | "youtube-shorts" | "instagram-reels")[];
  useLlm?: boolean;
  date?: string;
}

export async function runDailyLoop(opts: DailyLoopOptions = {}): Promise<DailyReport> {
  const date = opts.date ?? todayIso();
  const platforms =
    opts.platforms ??
    (parsePlatformsEnv() ?? ["tiktok", "youtube-shorts", "instagram-reels"]);
  const hooksPerProduct = opts.hooksPerProduct ?? 3;
  const productsPerDay = opts.productsPerDay ?? Number(process.env.PRINTER_DRAFTS_PER_DAY ?? 5);
  const useLlm = opts.useLlm ?? !!process.env.ANTHROPIC_API_KEY;

  logger.info(`=== Daily loop ${date} ===`);
  logger.info(`Platforms: ${platforms.join(", ")} | products/day=${productsPerDay} | hooks/product=${hooksPerProduct} | llm=${useLlm}`);

  const nicheScore = await pickPrimaryNiche();
  logger.info(`Niche: ${nicheScore.niche.label} (composite ${nicheScore.composite})`);

  const { source, products } = await loadLatestProducts(opts.csvPath);
  logger.info(`Loaded ${products.length} products from ${source}`);

  const topProducts = rankProductsForNiche(
    products,
    nicheScore.niche.category_codes,
    productsPerDay,
  );

  if (topProducts.length === 0) {
    throw new Error("No products matched niche after ranking. Check your CSV.");
  }

  const formulas = await loadHookFormulas();
  const performanceBias = await getPerformanceBias();

  const drafts: Draft[] = [];
  for (const ps of topProducts) {
    const hooks = pickHooksForProduct(
      formulas,
      nicheScore.niche,
      ps.product,
      hooksPerProduct,
      performanceBias,
    );
    for (let i = 0; i < hooks.length; i++) {
      const hookFormula = hooks[i];
      const script = await generateScript(ps.product, nicheScore.niche, hookFormula, {
        useLlm,
        durationSec: 30,
      });
      const packages: PlatformPackage[] = [];
      const seed = stableSeed(`${script.draft_id}-${i}`);
      if (platforms.includes("tiktok")) packages.push(packageForTikTok(ps.product, nicheScore.niche, script, seed));
      if (platforms.includes("youtube-shorts")) packages.push(packageForYouTubeShorts(ps.product, nicheScore.niche, script, seed));
      if (platforms.includes("instagram-reels")) packages.push(packageForInstagramReels(ps.product, nicheScore.niche, script, seed));

      drafts.push({
        draft_id: script.draft_id,
        date,
        niche_id: nicheScore.niche.id,
        product: ps.product,
        product_score: ps,
        script,
        platforms: packages,
        status: "drafted",
      });
    }
  }

  await persistDrafts(date, drafts);
  const recommendedOrder = drafts
    .slice()
    .sort((a, b) => b.product_score.composite - a.product_score.composite)
    .map((d) => d.draft_id);

  const report: DailyReport = {
    date,
    niche: nicheScore,
    top_products: topProducts,
    drafts,
    recommended_post_order: recommendedOrder,
    learnings_from_yesterday: summarizeBias(performanceBias),
  };

  await writeReport(date, report);
  logger.info(`Wrote ${drafts.length} drafts → drafts/${date}/  and reports/${date}.md`);
  return report;
}

function parsePlatformsEnv(): ("tiktok" | "youtube-shorts" | "instagram-reels")[] | undefined {
  const raw = process.env.PRINTER_PLATFORMS;
  if (!raw) return undefined;
  const valid = new Set(["tiktok", "youtube-shorts", "instagram-reels"]);
  return raw
    .split(",")
    .map((s) => s.trim())
    .filter((s): s is "tiktok" | "youtube-shorts" | "instagram-reels" => valid.has(s));
}

function stableSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

async function persistDrafts(date: string, drafts: Draft[]): Promise<void> {
  const dir = join(DRAFTS_DIR, date);
  for (const d of drafts) {
    const filename = `${d.product.product_id}-${d.script.hook_formula_id}-${d.draft_id.slice(0, 8)}.json`;
    await writeJson(join(dir, filename), d);
  }
}

function summarizeBias(bias: Record<string, number>): string[] {
  const entries = Object.entries(bias).sort((a, b) => b[1] - a[1]);
  if (entries.length === 0) return ["No prior performance data yet."];
  const top = entries.slice(0, 3).map(([id, b]) => `Hook '${id}' is +${(b * 100).toFixed(0)}% vs avg`);
  const bottom = entries.slice(-2).map(([id, b]) => `Hook '${id}' is ${(b * 100).toFixed(0)}% vs avg`);
  return [...top, ...bottom];
}

async function writeReport(date: string, report: DailyReport): Promise<void> {
  const lines: string[] = [];
  lines.push(`# Daily Draft Queue — ${date}`);
  lines.push("");
  lines.push(`**Niche:** ${report.niche.niche.label} (composite ${report.niche.composite.toFixed(2)})`);
  lines.push("");
  lines.push(`> ${report.niche.niche.notes}`);
  lines.push("");
  lines.push("## Yesterday's learnings");
  for (const l of report.learnings_from_yesterday) lines.push(`- ${l}`);
  lines.push("");
  lines.push("## Top products today");
  lines.push("");
  lines.push("| # | Product | Price | Commission | Score | Why |");
  lines.push("|---|---|---|---|---|---|");
  report.top_products.forEach((p, i) => {
    lines.push(
      `| ${i + 1} | ${p.product.name} | $${p.product.price_usd.toFixed(2)} | ${p.product.commission_pct}% | ${p.composite.toFixed(2)} | ${p.rationale} |`,
    );
  });
  lines.push("");
  lines.push("## Drafts to film/render today");
  lines.push("");
  lines.push("> Skim each. Approve 5–10. Render. Post. Mark status in the draft JSON when you do.");
  lines.push("");
  report.recommended_post_order.forEach((id, i) => {
    const d = report.drafts.find((x) => x.draft_id === id);
    if (!d) return;
    lines.push(`### ${i + 1}. ${d.product.name}  \`(${d.script.hook_formula_id})\``);
    lines.push("");
    lines.push(`- **Hook:** ${d.script.hook}`);
    lines.push(`- **Body:** ${d.script.body}`);
    lines.push(`- **CTA:** ${d.script.cta}`);
    lines.push("");
    lines.push("**On-screen text beats:**");
    d.script.on_screen_text.forEach((t) => lines.push(`  - ${t}`));
    lines.push("");
    lines.push("**B-roll:**");
    d.script.b_roll_suggestions.forEach((b) => lines.push(`  - ${b}`));
    lines.push("");
    lines.push("**Platforms:**");
    for (const p of d.platforms) {
      lines.push(`  - \`${p.platform}\` (${p.recommended_duration_sec}s)`);
      if (p.title) lines.push(`    - Title: ${p.title}`);
      lines.push(`    - Caption: ${p.caption}`);
      if (p.description) {
        const firstLine = p.description.split("\n")[0];
        lines.push(`    - Description: ${firstLine}…`);
      }
    }
    lines.push("");
    lines.push(`- **Draft file:** \`drafts/${d.date}/${d.product.product_id}-${d.script.hook_formula_id}-${d.draft_id.slice(0, 8)}.json\``);
    lines.push("");
  });

  await writeText(join(REPORTS_DIR, `${date}.md`), lines.join("\n"));
}

export async function rankNichesCli(): Promise<void> {
  const ranked = await rankNiches();
  for (const r of ranked) {
    console.log(`${r.composite.toFixed(2).padStart(5)}  ${r.niche.id.padEnd(22)}  ${r.niche.label}`);
  }
}
