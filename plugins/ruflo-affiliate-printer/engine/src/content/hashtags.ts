import type { Niche, Product } from "../util/types.js";

const BROAD_TIKTOK = [
  "tiktokmademebuyit",
  "tiktokshopfinds",
  "amazonfinds",
  "musthavefinds",
  "viralproducts",
];

const NICHE_TAGS: Record<string, string[]> = {
  beauty: ["beautytok", "skincareroutine", "beautyfinds", "tiktokshopbeauty"],
  "home-gadgets": ["homehacks", "kitchengadgets", "cleantok", "hometok", "homefinds"],
  "tech-accessories": ["techtok", "gadgets", "techfinds", "setupinspo", "deskaesthetic"],
  "office-stationery": ["studytok", "deskorganization", "stationerylovers", "officeessentials"],
  "fitness-gear": ["fitnessgear", "recoverytools", "workoutfinds", "gymtok"],
  "pet-supplies": ["pettok", "dogtok", "cattok", "pethacks", "petfinds"],
  "auto-accessories": ["caraccessories", "cartiktok", "cardetailing", "cartok"],
  "fashion-accessories": ["fashionfinds", "ootd", "accessories", "outfitinspo"],
};

const PLATFORM_LIMITS = {
  tiktok: 6,
  "youtube-shorts": 8,
  "instagram-reels": 15,
} as const;

function productTokens(product: Product): string[] {
  return product.name
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .split(/\s+/)
    .filter((t) => t.length > 3)
    .slice(0, 3);
}

export function generateHashtags(
  niche: Niche,
  product: Product,
  platform: keyof typeof PLATFORM_LIMITS,
): string[] {
  const limit = PLATFORM_LIMITS[platform];
  const seen = new Set<string>();
  const out: string[] = [];

  const push = (tag: string): void => {
    const clean = tag.replace(/[^a-z0-9]/gi, "").toLowerCase();
    if (clean.length < 3 || seen.has(clean)) return;
    seen.add(clean);
    out.push(`#${clean}`);
  };

  for (const t of NICHE_TAGS[niche.id] ?? []) push(t);
  for (const t of BROAD_TIKTOK.slice(0, 2)) push(t);
  for (const t of productTokens(product)) push(t);

  if (platform === "instagram-reels") {
    for (const t of BROAD_TIKTOK) push(t);
    push("reels");
    push("explore");
    push(niche.id.replace(/-/g, ""));
  }

  if (platform === "youtube-shorts") {
    push("shorts");
    push(`${niche.id.replace(/-/g, "")}shorts`);
  }

  return out.slice(0, limit);
}
