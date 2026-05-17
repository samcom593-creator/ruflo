import type { Niche, PlatformPackage, Product, Script } from "../util/types.js";
import { generateCaption } from "../content/caption.js";
import { generateHashtags } from "../content/hashtags.js";

export function packageForTikTok(
  product: Product,
  niche: Niche,
  script: Script,
  seed: number,
): PlatformPackage {
  const caption = generateCaption(product, script, seed);
  const hashtags = generateHashtags(niche, product, "tiktok");
  return {
    platform: "tiktok",
    caption: `${caption} ${hashtags.join(" ")}`.trim(),
    hashtags,
    recommended_duration_sec: 30,
    notes: [
      "Drop affiliate link as the linked product in TikTok Shop (orange cart). DO NOT put a clickable URL in the caption — TikTok suppresses.",
      "Use a trending sound at low volume under your voiceover. Pull from TT's 'rising' sounds in the last 7 days.",
      "First 1 second is everything: text on screen by frame 5.",
    ],
  };
}
