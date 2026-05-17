import type { HookFormula, Niche, Product } from "../util/types.js";
import { logger } from "../util/logger.js";

interface LlmScriptInput {
  product: Product;
  niche: Niche;
  formula: HookFormula;
  seedHook: string;
  durationSec: number;
}

interface LlmScriptOutput {
  hook: string;
  body: string;
  cta: string;
}

const MODEL = process.env.PRINTER_LLM_MODEL ?? "claude-sonnet-4-6";

export async function tryLlmScript(
  input: LlmScriptInput,
): Promise<LlmScriptOutput | null> {
  if (!process.env.ANTHROPIC_API_KEY) return null;

  let Anthropic: typeof import("@anthropic-ai/sdk").default;
  try {
    const mod = await import("@anthropic-ai/sdk");
    Anthropic = mod.default;
  } catch {
    logger.warn(
      "@anthropic-ai/sdk not installed; falling back to template script. Run `npm install @anthropic-ai/sdk` to enable.",
    );
    return null;
  }

  const client = new Anthropic();
  const prompt = buildPrompt(input);

  try {
    const resp = await client.messages.create({
      model: MODEL,
      max_tokens: 800,
      messages: [{ role: "user", content: prompt }],
    });
    const text = resp.content
      .filter((b) => b.type === "text")
      .map((b) => (b as { type: "text"; text: string }).text)
      .join("\n");
    return parseScript(text);
  } catch (err) {
    logger.warn(`LLM script gen failed: ${(err as Error).message}. Falling back to template.`);
    return null;
  }
}

function buildPrompt(input: LlmScriptInput): string {
  const { product, niche, formula, seedHook, durationSec } = input;
  return `You write faceless short-form video scripts for affiliate marketers on TikTok Shop, YouTube Shorts, and Instagram Reels.

PRODUCT: ${product.name}
PRICE: $${product.price_usd.toFixed(2)}
NICHE: ${niche.label}
DURATION: ${durationSec} seconds
HOOK FORMULA: "${formula.name}" (${formula.vibe})
TEMPLATE-RENDERED HOOK (rewrite, don't reuse verbatim): "${seedHook}"

Write a script with three sections. Tight. Punchy. Faceless (no "I'm walking around" etc — describe what's on screen). No emojis in the script itself. No hashtags. No fake claims. No "millions of people". The viewer is skeptical and 0.8 seconds from scrolling.

Return EXACTLY this format:

HOOK: <one sentence, max 12 words, must work as on-screen text in the first 1.5 seconds>
BODY: <2-4 sentences describing what happens on screen in the middle of the video. Specific actions, specific shots.>
CTA: <one sentence pointing to TikTok Shop orange cart / link in bio. Soft, not desperate.>`;
}

function parseScript(text: string): LlmScriptOutput | null {
  const hookMatch = text.match(/HOOK:\s*(.+?)(?=\nBODY:|$)/s);
  const bodyMatch = text.match(/BODY:\s*(.+?)(?=\nCTA:|$)/s);
  const ctaMatch = text.match(/CTA:\s*(.+?)$/s);
  if (!hookMatch || !bodyMatch || !ctaMatch) return null;
  return {
    hook: hookMatch[1].trim(),
    body: bodyMatch[1].trim(),
    cta: ctaMatch[1].trim(),
  };
}
