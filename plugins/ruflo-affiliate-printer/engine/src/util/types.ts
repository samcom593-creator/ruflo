export interface Niche {
  id: string;
  label: string;
  category_codes: string[];
  avgCommissionPct: number;
  commissionScore: number;
  viralityScore: number;
  demoFriendliness: number;
  competitionDensity: number;
  regulatoryRisk: number;
  contentDifficulty: number;
  notes: string;
}

export interface NicheScore {
  niche: Niche;
  composite: number;
  rationale: string;
}

export interface Product {
  product_id: string;
  name: string;
  category: string;
  price_usd: number;
  commission_pct: number;
  sales_30d: number;
  est_views_30d: number;
  competitors_30d: number;
  affiliate_url: string;
}

export interface ProductScore {
  product: Product;
  commissionValuePerSale: number;
  salesVelocity: number;
  trendSignal: number;
  competitionPenalty: number;
  composite: number;
  rationale: string;
}

export interface HookFormula {
  id: string;
  name: string;
  template: string;
  vibe: string;
  best_for: string[];
}

export interface Script {
  draft_id: string;
  product_id: string;
  hook_formula_id: string;
  niche_id: string;
  duration_sec: number;
  hook: string;
  body: string;
  cta: string;
  on_screen_text: string[];
  b_roll_suggestions: string[];
  generated_at: string;
  llm_used: boolean;
}

export interface PlatformPackage {
  platform: "tiktok" | "youtube-shorts" | "instagram-reels";
  title?: string;
  caption: string;
  description?: string;
  hashtags: string[];
  recommended_duration_sec: number;
  notes: string[];
}

export interface Draft {
  draft_id: string;
  date: string;
  niche_id: string;
  product: Product;
  product_score: ProductScore;
  script: Script;
  platforms: PlatformPackage[];
  status: "drafted" | "approved" | "posted" | "killed";
  performance?: DraftPerformance;
}

export interface DraftPerformance {
  posted_at?: string;
  platform_views: Record<string, number>;
  platform_likes: Record<string, number>;
  platform_clicks: Record<string, number>;
  attributed_sales: number;
  attributed_revenue_usd: number;
  attributed_commission_usd: number;
  last_updated: string;
}

export interface DailyReport {
  date: string;
  niche: NicheScore;
  top_products: ProductScore[];
  drafts: Draft[];
  recommended_post_order: string[];
  learnings_from_yesterday: string[];
}
