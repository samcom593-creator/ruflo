import { join } from "node:path";
import { DATA_DIR, readJson } from "../util/fs.js";
import type { HookFormula, Niche, Product } from "../util/types.js";
import { mulberry32, pickN } from "../util/seed.js";

interface HooksFile {
  _meta: { purpose: string; updated: string };
  formulas: HookFormula[];
}

export async function loadHookFormulas(): Promise<HookFormula[]> {
  const data = await readJson<HooksFile>(join(DATA_DIR, "hook-formulas.json"));
  return data.formulas;
}

export function pickHooksForProduct(
  formulas: HookFormula[],
  niche: Niche,
  product: Product,
  n = 3,
  performanceBias: Record<string, number> = {},
): HookFormula[] {
  const eligible = formulas.filter(
    (f) => f.best_for.includes("all") || f.best_for.includes(niche.id),
  );

  const scored = eligible.map((f) => ({
    formula: f,
    weight: 1 + (performanceBias[f.id] ?? 0),
  }));

  const seed = `${niche.id}-${product.product_id}-${new Date().toISOString().slice(0, 10)}`;
  const rand = mulberry32(seed);

  const expanded: HookFormula[] = [];
  for (const { formula, weight } of scored) {
    const reps = Math.max(1, Math.round(weight * 2));
    for (let i = 0; i < reps; i++) expanded.push(formula);
  }
  const unique = new Map<string, HookFormula>();
  for (const f of pickN(expanded, n * 4, rand)) {
    if (!unique.has(f.id)) unique.set(f.id, f);
    if (unique.size >= n) break;
  }
  return [...unique.values()].slice(0, n);
}

const PRODUCT_NOUN_FALLBACKS: Record<string, string> = {
  beauty: "beauty pick",
  "home-gadgets": "gadget",
  "tech-accessories": "tech accessory",
  "office-stationery": "desk pick",
  "fitness-gear": "fitness pick",
  "pet-supplies": "pet hack",
  "auto-accessories": "car upgrade",
  "fashion-accessories": "accessory",
};

const CONTEXT_ROOMS: Record<string, string> = {
  beauty: "vanity",
  "home-gadgets": "kitchen",
  "tech-accessories": "setup",
  "office-stationery": "desk",
  "fitness-gear": "gym bag",
  "pet-supplies": "house",
  "auto-accessories": "car",
  "fashion-accessories": "closet",
};

export function renderHook(
  formula: HookFormula,
  product: Product,
  niche: Niche,
): string {
  const productNoun =
    PRODUCT_NOUN_FALLBACKS[niche.id] ?? "thing";
  const categoryNoun = niche.label.toLowerCase().replace(/&/g, "and");
  const contextRoom = CONTEXT_ROOMS[niche.id] ?? "space";

  return formula.template
    .replaceAll("{product_noun}", productNoun)
    .replaceAll("{category_noun}", categoryNoun)
    .replaceAll("{context_room}", contextRoom)
    .replaceAll("{price}", product.price_usd.toFixed(0))
    .replaceAll("{actual_price}", `$${product.price_usd.toFixed(0)}`)
    .replaceAll("{high_price}", `$${(product.price_usd * 4).toFixed(0)}`)
    .replaceAll("{expensive_alternative}", "the brand-name version")
    .replaceAll("{competitor}", "the $50 version")
    .replaceAll("{pain_point}", inferPainPoint(niche.id))
    .replaceAll("{desired_outcome}", inferOutcome(niche.id))
    .replaceAll("{trait}", `love a clean ${contextRoom}`)
    .replaceAll("{persona}", inferPersona(niche.id))
    .replaceAll("{industry_lie}", "you need to spend a fortune for this")
    .replaceAll("{n}", "5")
    .replaceAll("{highlight_n}", "3")
    .replaceAll("{score}", "9")
    .replaceAll("{time_or_money}", "hours every week")
    .replaceAll("{season}", currentSeasonLabel())
    .replaceAll("{trending_format}", "this");
}

function inferPainPoint(nicheId: string): string {
  const map: Record<string, string> = {
    beauty: "spend an hour on your hair every morning",
    "home-gadgets": "have clutter taking over your counters",
    "tech-accessories": "have cables tangled everywhere",
    "office-stationery": "have a chaotic desk",
    "fitness-gear": "feel tight after sitting all day",
    "pet-supplies": "have hair on every surface",
    "auto-accessories": "have a messy car",
    "fashion-accessories": "can never find what you need fast",
  };
  return map[nicheId] ?? "have this exact problem";
}

function inferOutcome(nicheId: string): string {
  const map: Record<string, string> = {
    beauty: "wake up with a routine that actually works",
    "home-gadgets": "have a kitchen that runs itself",
    "tech-accessories": "have the setup you've seen on Pinterest",
    "office-stationery": "stop losing pens forever",
    "fitness-gear": "feel better after one session",
    "pet-supplies": "stop fighting fur all day",
    "auto-accessories": "have a car that feels new again",
    "fashion-accessories": "grab and go in under a minute",
  };
  return map[nicheId] ?? "fix this once and for all";
}

function inferPersona(nicheId: string): string {
  const map: Record<string, string> = {
    beauty: "morning person",
    "home-gadgets": "home cook",
    "tech-accessories": "work-from-home person",
    "office-stationery": "student or remote worker",
    "fitness-gear": "lifter",
    "pet-supplies": "pet parent",
    "auto-accessories": "commuter",
    "fashion-accessories": "girlie",
  };
  return map[nicheId] ?? "person";
}

function currentSeasonLabel(): string {
  const m = new Date().getMonth();
  if (m <= 1 || m === 11) return "winter";
  if (m <= 4) return "spring";
  if (m <= 7) return "summer";
  return "fall";
}
