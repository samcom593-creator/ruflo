import { parse } from "csv-parse/sync";
import { join } from "node:path";
import { DATA_DIR, listFiles, readText, fileExists } from "../util/fs.js";
import type { Product } from "../util/types.js";
import { logger } from "../util/logger.js";

const REQUIRED_COLUMNS = [
  "product_id",
  "name",
  "category",
  "price_usd",
  "commission_pct",
  "sales_30d",
  "est_views_30d",
  "competitors_30d",
  "affiliate_url",
] as const;

export async function loadProductsFromCsv(path: string): Promise<Product[]> {
  const raw = await readText(path);
  const rows = parse(raw, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
  }) as Record<string, string>[];

  if (rows.length === 0) return [];

  const firstRow = rows[0];
  const missing = REQUIRED_COLUMNS.filter((c) => !(c in firstRow));
  if (missing.length > 0) {
    throw new Error(
      `CSV missing required columns: ${missing.join(", ")}. ` +
        `Required: ${REQUIRED_COLUMNS.join(", ")}`,
    );
  }

  return rows.map((r) => ({
    product_id: r.product_id,
    name: r.name,
    category: r.category,
    price_usd: Number(r.price_usd),
    commission_pct: Number(r.commission_pct),
    sales_30d: Number(r.sales_30d),
    est_views_30d: Number(r.est_views_30d),
    competitors_30d: Number(r.competitors_30d),
    affiliate_url: r.affiliate_url,
  }));
}

export async function loadLatestProducts(csvPath?: string): Promise<{
  source: string;
  products: Product[];
}> {
  if (csvPath) {
    return { source: csvPath, products: await loadProductsFromCsv(csvPath) };
  }

  const userDir = join(DATA_DIR, "products");
  if (await fileExists(userDir)) {
    const files = (await listFiles(userDir))
      .filter((f) => f.endsWith(".csv"))
      .sort()
      .reverse();
    if (files.length > 0) {
      const chosen = join(userDir, files[0]);
      logger.info(`Loading user products CSV: ${files[0]}`);
      return { source: chosen, products: await loadProductsFromCsv(chosen) };
    }
  }

  const sample = join(DATA_DIR, "sample-products.csv");
  logger.warn(
    "No user CSV found in data/products/. Using sample-products.csv. " +
      "Export your TikTok Shop affiliate marketplace CSV and drop it in data/products/ to use live data.",
  );
  return { source: sample, products: await loadProductsFromCsv(sample) };
}
