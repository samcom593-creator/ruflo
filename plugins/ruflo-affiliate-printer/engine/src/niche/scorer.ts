import { join } from "node:path";
import { DATA_DIR, readJson } from "../util/fs.js";
import type { Niche, NicheScore } from "../util/types.js";

interface NichesFile {
  _meta: { scoring: string; updated: string; source: string };
  niches: Niche[];
}

const WEIGHTS = {
  commission: 0.2,
  virality: 0.2,
  demo: 0.2,
  competitionInverse: 0.15,
  regRiskInverse: 0.1,
  contentDifficultyInverse: 0.15,
};

export function scoreNiche(n: Niche): NicheScore {
  const composite =
    n.commissionScore * WEIGHTS.commission +
    n.viralityScore * WEIGHTS.virality +
    n.demoFriendliness * WEIGHTS.demo +
    (10 - n.competitionDensity) * WEIGHTS.competitionInverse +
    (10 - n.regulatoryRisk) * WEIGHTS.regRiskInverse +
    (10 - n.contentDifficulty) * WEIGHTS.contentDifficultyInverse;

  const rationale =
    `${n.label}: commission=${n.commissionScore}, virality=${n.viralityScore}, demo=${n.demoFriendliness}, ` +
    `competition=${n.competitionDensity}, regRisk=${n.regulatoryRisk}, contentDifficulty=${n.contentDifficulty} ` +
    `→ composite=${composite.toFixed(2)}`;

  return { niche: n, composite: Number(composite.toFixed(3)), rationale };
}

export async function loadNiches(): Promise<Niche[]> {
  const data = await readJson<NichesFile>(join(DATA_DIR, "niches.json"));
  return data.niches;
}

export async function rankNiches(): Promise<NicheScore[]> {
  const niches = await loadNiches();
  return niches
    .map(scoreNiche)
    .sort((a, b) => b.composite - a.composite);
}

export async function pickPrimaryNiche(): Promise<NicheScore> {
  const pinned = process.env.PRINTER_NICHE;
  const ranked = await rankNiches();
  if (pinned) {
    const match = ranked.find((r) => r.niche.id === pinned);
    if (match) return match;
  }
  return ranked[0];
}
