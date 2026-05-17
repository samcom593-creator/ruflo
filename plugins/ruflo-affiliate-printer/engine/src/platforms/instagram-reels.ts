import type { Niche, PlatformPackage, Product, Script } from "../util/types.js";
import { generateCaption } from "../content/caption.js";
import { generateHashtags } from "../content/hashtags.js";

export function packageForInstagramReels(
  product: Product,
  niche: Niche,
  script: Script,
  seed: number,
): PlatformPackage {
  const caption = generateCaption(product, script, seed);
  const hashtags = generateHashtags(niche, product, "instagram-reels");

  return {
    platform: "instagram-reels",
    caption: `${caption}\n.\n.\n.\n${hashtags.join(" ")}`,
    hashtags,
    recommended_duration_sec: 30,
    notes: [
      "IG suppresses clickable URLs in captions — put the affiliate link in bio (use Linktree/Beacons).",
      "Use original audio when possible — Reels currently boosts original audio over trending sound borrowing.",
      "Always cross-post the same edit to Stories with a poll sticker to boost engagement signal.",
    ],
  };
}
