import { randomUUID } from "node:crypto";
import type { HookFormula, Niche, Product, Script } from "../util/types.js";
import { renderHook } from "./hooks.js";
import { tryLlmScript } from "../llm/claude.js";

const BODY_TEMPLATES: Record<string, string> = {
  satisfying:
    "Show three quick close-ups of the {name} in action. Pause on the moment that makes the viewer say 'I need that'.",
  informative:
    "List 3 specific things this {name} does that the cheap version doesn't. Use on-screen text for each.",
  punchy:
    "Cut hard to the demo. No talking — just sound design and on-screen text driving the value home in under 10 seconds.",
  curious:
    "Frame the {name} like a secret. Show it doing its thing. End with 'okay so why isn't this everywhere yet'.",
  review:
    "Day 1, Day 7, Day 30 cuts. Show what changed. Keep your face out — show the result, the routine, the result again.",
  playful:
    "Stitch-style monologue over b-roll. Quick cuts. Keep it light. End with a wink toward the product.",
  "social-proof":
    "Open with a screenshot of comments or sales count. Then show the {name}. People bought it; show why.",
  listicle:
    "Numbers on screen. Each beat is 4-6s. The {name} gets the longest beat with the strongest reveal.",
  transformation:
    "Split-screen before/after, or a hard cut. The transformation has to be visible in under 3 seconds.",
  suspense:
    "Slow reveal. Build with a tease, withhold the payoff for 8-12 seconds, then drop it.",
  direct:
    "No fluff. State the problem, state the product, show it work, give the price, link in bio.",
  authority:
    "Speak with confidence. 'I've tried 10 of these — this is the one'. Then justify in 3 beats.",
  service:
    "Frame as a service to the viewer: 'so you don't waste money'. List 3-5 options, declare the winner.",
  challenge:
    "Set a stake at the start ('5 seconds or I refund you'). Then prove it. Stake makes them watch to the end.",
  value:
    "Price comparison on screen. The expensive version vs this one. The {name} should look identical or better.",
  response:
    "Frame as response to a real or implied comment. 'You asked for X under $30 — here'.",
  intimate:
    "Slow, almost whispered tone (or just slow on-screen text). Treat it like you're telling a friend.",
  edgy:
    "Take a side. Pick a fight with an industry norm. The {name} is your proof.",
  visual:
    "Zero voiceover. Just music + text + product. Let the demo do everything.",
  urgency:
    "Time-anchor the regret ('I should've bought this a year ago'). Implies viewer is on the same path.",
  psychology:
    "Pattern-interrupt the assumption. 'You don't think you need this' → demo → 'now watch yourself reach for it'.",
  explainer:
    "Title card: 'Why it's viral'. Then 2-3 reasons with on-screen text and matching b-roll.",
  personal:
    "First-person framing. 'First thing I buy is this'. Implies authority through personal use.",
  asmr:
    "Sound-on bait. Quiet room, mic close to the {name}. Let the click/pour/snap sell it.",
  structured:
    "Problem → Solution → Price → Link. Hard cuts. 6 seconds per beat. Done in 24.",
  interactive:
    "Score it out of 10 on screen. Invite viewers to argue in comments — comments boost the algo.",
  comparison:
    "Two products on screen. Same task. The {name} wins; show the gap.",
  trust:
    "Disclose honestly: 'I bought it, here's what nobody mentions'. Honesty builds the click.",
  outcome:
    "Lead with the outcome ('this $X saved me Y'). Then reverse-engineer to the {name}.",
  "anti-establishment":
    "Frame the old way as the rip-off. The {name} is the rebellion.",
  educational:
    "How-to format. 3 steps using the {name}. Each step gets a beat.",
  trendy:
    "Open by naming the trending format/sound. Use it. Apply it to the {name}.",
  honest:
    "Confess: 'I judged this too fast'. Then show why it actually works.",
  callback:
    "Reference past videos ('everyone asks about this'). Implies a track record.",
  seasonal:
    "Anchor to the season. Gift, summer, back-to-school. Time-bound urgency.",
  reveal:
    "Frame the {name} as the answer to a question viewers didn't know to ask.",
  skeptic:
    "Open from the skeptic's POV. Then convert yourself on camera (or in on-screen text).",
};

function bodyForVibe(vibe: string, product: Product): string {
  const template = BODY_TEMPLATES[vibe] ?? BODY_TEMPLATES["direct"];
  return template.replaceAll("{name}", product.name);
}

function ctaFor(product: Product): string {
  return `Link in bio for ${product.name} — $${product.price_usd.toFixed(2)} on TikTok Shop. Tap orange cart icon if you see it.`;
}

function onScreenTextFor(product: Product, hook: string): string[] {
  return [
    hook.length > 60 ? hook.slice(0, 57) + "..." : hook,
    `${product.name}`,
    `$${product.price_usd.toFixed(2)}`,
    "Link in bio →",
  ];
}

function bRollFor(product: Product, vibe: string): string[] {
  const base = [
    `Close-up of ${product.name} unboxing`,
    `${product.name} in use (primary action)`,
    `Before / after or result frame`,
    `Product on neutral background with price overlay`,
  ];
  if (vibe === "asmr") base.unshift(`Mic-close audio of ${product.name}`);
  if (vibe === "comparison")
    base.unshift(`Side-by-side: ${product.name} vs cheaper/older alternative`);
  if (vibe === "transformation") base.unshift("Before state on screen 1-2s");
  return base;
}

export async function generateScript(
  product: Product,
  niche: Niche,
  formula: HookFormula,
  opts: { useLlm?: boolean; durationSec?: number } = {},
): Promise<Script> {
  const duration = opts.durationSec ?? 30;
  const renderedHook = renderHook(formula, product, niche);

  let hook = renderedHook;
  let body = bodyForVibe(formula.vibe, product);
  let cta = ctaFor(product);
  let llm_used = false;

  if (opts.useLlm && process.env.ANTHROPIC_API_KEY) {
    const llm = await tryLlmScript({
      product,
      niche,
      formula,
      seedHook: renderedHook,
      durationSec: duration,
    });
    if (llm) {
      hook = llm.hook;
      body = llm.body;
      cta = llm.cta;
      llm_used = true;
    }
  }

  return {
    draft_id: randomUUID(),
    product_id: product.product_id,
    hook_formula_id: formula.id,
    niche_id: niche.id,
    duration_sec: duration,
    hook,
    body,
    cta,
    on_screen_text: onScreenTextFor(product, hook),
    b_roll_suggestions: bRollFor(product, formula.vibe),
    generated_at: new Date().toISOString(),
    llm_used,
  };
}
