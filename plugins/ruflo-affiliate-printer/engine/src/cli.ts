#!/usr/bin/env node
import { runDailyLoop, rankNichesCli } from "./pipeline.js";
import { loadLatestProducts } from "./products/loader.js";
import { rankProducts } from "./products/scorer.js";
import { ingestAnalyticsCsv } from "./tracking/dashboard.js";
import { summarize as summarizeAbTest } from "./tracking/abtest.js";
import { logger } from "./util/logger.js";

interface ParsedFlags {
  [k: string]: string | boolean;
}

function parseFlags(argv: string[]): { sub: string; flags: ParsedFlags } {
  const sub = argv[0] ?? "help";
  const flags: ParsedFlags = {};
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith("--")) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return { sub, flags };
}

async function main(): Promise<void> {
  const { sub, flags } = parseFlags(process.argv.slice(2));

  switch (sub) {
    case "daily-loop": {
      await runDailyLoop({
        csvPath: typeof flags.csv === "string" ? flags.csv : undefined,
        useLlm: flags.llm === true ? true : undefined,
        date: typeof flags.date === "string" ? flags.date : undefined,
      });
      return;
    }
    case "niche-scan": {
      await rankNichesCli();
      return;
    }
    case "product-rank": {
      const csv = typeof flags.csv === "string" ? flags.csv : undefined;
      const top = Number(flags.top ?? 10);
      const { source, products } = await loadLatestProducts(csv);
      logger.info(`Source: ${source} | ${products.length} products`);
      const ranked = rankProducts(products, top);
      console.log("\nrank  score   commission  velocity  trend   product");
      ranked.forEach((p, i) => {
        console.log(
          `${String(i + 1).padStart(4)}  ${p.composite.toFixed(2).padStart(5)}  $${p.commissionValuePerSale.toFixed(2).padStart(7)}    ${p.salesVelocity.toFixed(2).padStart(5)}    ${p.trendSignal.toFixed(2).padStart(5)}   ${p.product.name}`,
        );
      });
      return;
    }
    case "ingest-analytics": {
      const csv = typeof flags.csv === "string" ? flags.csv : undefined;
      if (!csv) throw new Error("--csv <path> required");
      const res = await ingestAnalyticsCsv(csv);
      logger.info(`Ingested. Updated ${res.updated} drafts. ${res.notFound} draft IDs not found.`);
      return;
    }
    case "abtest-summary": {
      console.log(await summarizeAbTest());
      return;
    }
    case "help":
    case "--help":
    case "-h":
    default: {
      console.log(`affiliate-printer <subcommand> [flags]

Subcommands:
  daily-loop          Run the full pipeline: niche → products → scripts → drafts → report.
                        Flags: --csv <path>  --llm  --date YYYY-MM-DD
  niche-scan          Print niches ranked by composite score.
  product-rank        Rank products in a CSV (or sample).
                        Flags: --csv <path>  --top <n>
  ingest-analytics    Update drafts with performance data from a TikTok analytics CSV.
                        Flags: --csv <path>
  abtest-summary      Print hook-formula performance summary.
  help                This message.

Env vars:
  ANTHROPIC_API_KEY     Enables LLM-driven script gen (Claude).
  PRINTER_NICHE         Pin a niche (e.g. 'beauty', 'home-gadgets').
  PRINTER_PLATFORMS     Comma-separated (default: tiktok,youtube-shorts,instagram-reels).
  PRINTER_DRAFTS_PER_DAY  How many products to draft daily (default 5).
  PRINTER_LLM_MODEL     Override Claude model id (default 'claude-sonnet-4-6').
  PRINTER_DEBUG=1       Verbose logging.
`);
    }
  }
}

main().catch((err) => {
  logger.error((err as Error).message);
  process.exit(1);
});
