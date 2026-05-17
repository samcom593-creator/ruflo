import type { Niche, PlatformPackage, Product, Script } from "../util/types.js";
import { generateCaption } from "../content/caption.js";
import { generateHashtags } from "../content/hashtags.js";

export function packageForYouTubeShorts(
  product: Product,
  niche: Niche,
  script: Script,
  seed: number,
): PlatformPackage {
  const caption = generateCaption(product, script, seed);
  const hashtags = generateHashtags(niche, product, "youtube-shorts");

  const title = buildTitle(product, script);
  const description = [
    caption,
    "",
    `Get it here: ${product.affiliate_url}`,
    "",
    "(This is an affiliate link — I may earn a small commission at no extra cost to you.)",
    "",
    hashtags.join(" "),
  ].join("\n");

  return {
    platform: "youtube-shorts",
    title,
    caption,
    description,
    hashtags,
    recommended_duration_sec: 45,
    notes: [
      "YouTube Shorts allow clickable links in description — put affiliate URL there.",
      "Title MUST contain #shorts for the shorts shelf.",
      "First 60 frames should be a strong visual hook — YT Shorts has lower retention than TikTok.",
    ],
  };
}

function buildTitle(product: Product, script: Script): string {
  const base = script.hook.split(".")[0].trim();
  const trimmed = base.length > 70 ? base.slice(0, 67) + "..." : base;
  return `${trimmed} #shorts`;
}
