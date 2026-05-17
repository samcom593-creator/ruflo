import type { Product, ProductScore } from "../util/types.js";

export function scoreProduct(p: Product): ProductScore {
  const commissionValuePerSale = (p.price_usd * p.commission_pct) / 100;

  const salesVelocity = Math.log10(Math.max(p.sales_30d, 1) + 1);

  const viewsPerSale = p.est_views_30d / Math.max(p.sales_30d, 1);
  const trendSignal =
    Math.log10(Math.max(p.est_views_30d, 1) + 1) /
    Math.log10(Math.max(viewsPerSale, 10));

  const competitionPenalty = Math.log10(Math.max(p.competitors_30d, 1) + 10);

  const composite =
    (commissionValuePerSale * salesVelocity * trendSignal) /
    competitionPenalty;

  const rationale =
    `$${commissionValuePerSale.toFixed(2)}/sale × velocity=${salesVelocity.toFixed(2)} × ` +
    `trend=${trendSignal.toFixed(2)} / competition=${competitionPenalty.toFixed(2)} ` +
    `= ${composite.toFixed(2)}`;

  return {
    product: p,
    commissionValuePerSale: Number(commissionValuePerSale.toFixed(2)),
    salesVelocity: Number(salesVelocity.toFixed(3)),
    trendSignal: Number(trendSignal.toFixed(3)),
    competitionPenalty: Number(competitionPenalty.toFixed(3)),
    composite: Number(composite.toFixed(3)),
    rationale,
  };
}

export function rankProducts(products: Product[], topN = 5): ProductScore[] {
  return products
    .map(scoreProduct)
    .sort((a, b) => b.composite - a.composite)
    .slice(0, topN);
}

export function rankProductsForNiche(
  products: Product[],
  nicheCategoryCodes: string[],
  topN = 5,
): ProductScore[] {
  const inNiche = products.filter((p) =>
    nicheCategoryCodes.some(
      (c) =>
        p.category.toLowerCase().includes(c.toLowerCase()) ||
        c.toLowerCase().includes(p.category.toLowerCase()),
    ),
  );
  const pool = inNiche.length > 0 ? inNiche : products;
  return rankProducts(pool, topN);
}
