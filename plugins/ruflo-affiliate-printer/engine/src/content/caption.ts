import type { Product, Script } from "../util/types.js";

const CAPTION_OPENERS = [
  "okay this is one of those things you don't think you need",
  "the kind of thing you buy once and quietly tell your group chat about",
  "if you've been scrolling for this exact thing — here it is",
  "I will be recommending this until everyone owns one",
  "found while doom-scrolling, kept because it actually works",
  "this is the upgrade nobody told you about",
  "spending money on the wrong stuff for years — fixed it with this",
];

const CTA_LINES = [
  "Link in bio + orange cart 🛒",
  "Tap the cart, thank me later",
  "On sale rn — bio link if you want it",
  "Saved you a search — link in bio",
];

export function generateCaption(
  product: Product,
  script: Script,
  hashSeed: number,
): string {
  const opener = CAPTION_OPENERS[hashSeed % CAPTION_OPENERS.length];
  const cta = CTA_LINES[hashSeed % CTA_LINES.length];
  return `${opener} — ${product.name.toLowerCase()}. ${cta}`;
}
