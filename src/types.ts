// ───── Grading Companies ─────

export type GradingCompany = 'PSA' | 'TAG' | 'Beckett' | 'ARS' | 'CGC' | 'PSG';

export const GRADING_COMPANIES: GradingCompany[] = ['PSA', 'TAG', 'Beckett', 'ARS', 'CGC', 'PSG'];

export const COMPANY_LABELS: Record<GradingCompany, string> = {
  PSA: 'PSA',
  TAG: 'TAG',
  Beckett: 'Beckett (BGS)',
  ARS: 'ARS',
  CGC: 'CGC',
  PSG: 'Premier (PSG)',
};

// ───── Card Games ─────

export const CARD_GAMES = [
  'Pokémon',
  'Magic: The Gathering',
  'Yu-Gi-Oh!',
  'Dragon Ball Super',
  'One Piece',
  'Lorcana',
  'Flesh and Blood',
  'Digimon',
  'Gundam',
  'Star Wars: Unlimited',
  'MetaZoo',
  'Panini',
  'Topps',
  'Upper Deck',
  'Sports Cards',
  'Other',
] as const;

// ───── Service Levels ─────

export interface ServiceLevel {
  id: string;
  name: string;
  baseFee: number;
  turnaround: string;       // e.g., "65 business days"
  minCards?: number;         // e.g., 20 for PSA Value
  maxDeclaredValue?: number; // max value before upcharges apply
}

export interface ValueUpcharge {
  minValue: number;
  maxValue: number | null;   // null = no upper limit
  fee: number;
}

export interface ScoringOption {
  name: string;
  additionalFee: number;
}

export interface CompanyFeeStructure {
  company: GradingCompany;
  serviceLevels: ServiceLevel[];
  valueUpcharges: ValueUpcharge[];
  scoringOptions?: ScoringOption[];   // TAG specific
  insuranceFee?: number;              // per $100 of declared value
  shippingEstimate?: number;          // base return shipping
  pricingUrl?: string;                // link to official pricing page
}

// ───── Grade Values ─────

export type GradeNumber = 1 | 1.5 | 2 | 2.5 | 3 | 3.5 | 4 | 4.5 | 5 | 5.5 | 6 | 6.5 | 7 | 7.5 | 8 | 8.5 | 9 | 9.5 | 10;

// ───── Premium / alternate "10" grades ─────
// PriceCharting tracks several distinct "10" grades. PSA 10 is the default
// grade-10 value; users can opt a card into one of these premium variants.
export type TenVariantKey = 'tag10' | 'tag10pristine' | 'bgs10' | 'bgs10black' | 'cgc10pristine' | 'ace10' | 'psa10';
// 'psa10' is not a lookup column — it is an explicit "value this card at the
// plain PSA 10 price" pick, for a card whose grader would otherwise default to
// its own 10 (see COMPANY_STANDARD_TEN).

// The grader's own standard "10" price that a card graded by that company is
// valued at by default (a BGS 10 is not a PSA 10). Graders without their own
// PriceCharting column (ARS, PSG, CGC's non-Pristine 10) fall back to PSA 10.
export const COMPANY_STANDARD_TEN: Partial<Record<GradingCompany, TenVariantKey>> = {
  Beckett: 'bgs10',
  TAG: 'tag10',
};

export const TEN_VARIANTS: { key: TenVariantKey; label: string }[] = [
  { key: 'bgs10black', label: 'BGS Black Label' },
  { key: 'cgc10pristine', label: 'CGC Pristine' },
  { key: 'tag10', label: 'TAG 10' },
  { key: 'tag10pristine', label: 'TAG 10 Pristine' },
  { key: 'bgs10', label: 'BGS 10' },
  { key: 'ace10', label: 'ACE 10' },
];

// Premium "10+" grades that belong to a specific grader. Drives the default
// expected grade options, the per-card premium buttons, and per-company
// valuation (a premium only counts for cards graded by that company).
export const PREMIUM_TENS: { key: TenVariantKey; label: string; short: string; company: GradingCompany }[] = [
  { key: 'bgs10black', label: 'BGS Black Label', short: 'Black Label', company: 'Beckett' },
  { key: 'tag10pristine', label: 'TAG 10 Pristine', short: 'Pristine', company: 'TAG' },
  { key: 'cgc10pristine', label: 'CGC Pristine', short: 'Pristine', company: 'CGC' },
];

// Which grader each "10" variant belongs to (used to gate premium valuation).
export const TEN_VARIANT_COMPANY: Partial<Record<TenVariantKey, GradingCompany>> = {
  tag10: 'TAG', tag10pristine: 'TAG',
  bgs10: 'Beckett', bgs10black: 'Beckett',
  cgc10pristine: 'CGC',
  psa10: 'PSA',
};

// The default expected grade can be a normal grade (1–10) or a premium 10+.
export type ExpectedGradeSetting = GradeNumber | TenVariantKey;

export const ALL_GRADES: GradeNumber[] = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5, 5.5, 6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];
export const DEFAULT_GRADES: GradeNumber[] = [9, 10];

// ───── Grading Submissions ─────
// A submission is a named batch of cards you'll send to a grader together.
// The name is just a label; each card keeps its own company/tier.

export interface Submission {
  id: string;
  name: string;
  defaultCompany: GradingCompany | null;   // grading company new cards in this batch default to
  includeInTotal: boolean;                 // count this submission toward the "All Submissions" total
}

// ───── Card Entry ─────

export interface GradingCard {
  id: string;
  submissionId?: string;   // which submission/batch this card belongs to
  cardName: string;
  cardGame: string;
  cardNumber: string;
  set: string;
  language: string;                    // e.g. 'EN', 'JP', 'KR', 'CN', 'DE', etc.
  pricePaid: number;
  rawPrice: number;
  gradeValues: Partial<Record<GradeNumber, number>>;  // grade → expected price
  targetGrade?: GradeNumber;           // expected grade — drives totals & greys higher columns (default: top)
  tenVariants?: Partial<Record<TenVariantKey, number>>;  // premium "10" prices from lookup
  tenVariant?: TenVariantKey | null;   // selected premium "10" (null = standard PSA 10)
  quantity: number;
  includeInTotal: boolean;             // count this card toward the summary totals
  company: GradingCompany | null;      // per-card override (null = use global)
  serviceLevel: string | null;         // per-card override (null = use global)
  customGradingFee: number | null;     // per-card flat grading price override (null = use tier / global custom)
  feePresetId?: string | null;         // saved fee preset this card uses (its live price wins over customGradingFee)
  noGrading: boolean;                  // exclude from grading calculations entirely
  scoring: boolean;                    // TAG scoring add-on
  pokemonCenter: boolean;              // Pokemon Center stamped variant (higher value)
  priceChartingUrl?: string;           // last successfully matched PriceCharting URL
  priceChartingTitle?: string;         // last successfully matched card title
  priceChartingLinkedKey?: string;     // name|number|set the link was made under; a later edit makes 🔍 search again
  notes: string;
  source: 'manual' | 'import';
}

// ───── Calculation Results ─────

export interface GradeResult {
  grade: GradeNumber;
  expectedPrice: number;
  gradingFee: number;
  upcharge: number;
  totalCost: number;         // gradingFee + upcharge + scoring
  profit: number;            // expectedPrice - pricePaid - totalCost
  multiplier: number;        // profit / pricePaid (ROI)
}

export interface CardCalculation {
  cardId: string;
  company: GradingCompany;
  serviceLevel: string;
  grades: GradeResult[];
  currentUpcharge: number;   // upcharge owed now, based on the card's present (raw) value
}

export interface CompanyComparisonResult {
  company: GradingCompany;
  serviceLevel: string;
  totalFees: number;
  totalUpcharges: number;
  totalCost: number;
  totalProfit: number;       // sum across all cards
  averageMultiplier: number;
}

// ───── Settings ─────

// A promo / affiliate code that discounts a grader's per-card fee. It can take a
// percent off, or set a flat per-card price, optionally scoped to one tier.
export interface PromoCode {
  id: string;
  code: string;                  // label, e.g. "EXPRESS20"
  company: GradingCompany;
  serviceLevel: string | null;   // tier id it applies to, or null = any tier
  type: 'percent' | 'flat';
  value: number;                 // percent off (0–100) or flat per-card price
  enabled: boolean;              // only applied when on
}

// A saved, named flat grading price (e.g. "Beckett show special $18") that can
// be applied to a card or to every card in one click. Company is optional and
// only used to also switch the card's grader when applied.
export interface FeePreset {
  id: string;
  name: string;
  company: GradingCompany | null;
  price: number;
}

export interface ProfitThresholds {
  green: number;        // profit >= green → green row
  yellow: number;       // profit >= yellow (and < green) → yellow row; below yellow → red row
  highlightGrade: 9 | 10;  // which grade's profit to use for highlighting
}

export interface AppSettings {
  darkMode: boolean;
  visibleGrades: GradeNumber[];
  showHalfGrades?: boolean;   // (deprecated) the Settings toggle is hidden; kept for back-compat
  defaultCompany: GradingCompany | null;
  defaultExpectedGrade: ExpectedGradeSetting;   // expected grade applied to newly added cards
  defaultServiceLevel: Record<GradingCompany, string>;
  feeOverrides: Record<GradingCompany, Partial<CompanyFeeStructure>>;
  defaultLanguage: string;             // e.g. 'EN', 'JP' — applied to new cards
  profitThresholds: ProfitThresholds;
  globalCustomGradingFee: number | null;  // flat grading price applied to all cards (null = use tiers)
  promoCodes: PromoCode[];                 // grader promo / affiliate code discounts
  feePresets: FeePreset[];                 // saved custom per-card grading prices
  deductRawFromProfit: boolean;            // subtract raw card cost from the summary's Best Grade Profit (default true)
  skipUnpricedCards: boolean;              // leave cards with no lookup prices out of the totals (no point grading them)
}

export const DEFAULT_SETTINGS: AppSettings = {
  darkMode: true,
  visibleGrades: [9, 10],
  defaultCompany: 'PSA',
  defaultExpectedGrade: 10,
  defaultServiceLevel: {
    PSA: 'value',
    TAG: 'standard',
    Beckett: 'base-subgrades',
    ARS: 'standard',
    CGC: 'standard',
    PSG: 'standard',
  },
  feeOverrides: {
    PSA: {},
    TAG: {},
    Beckett: {},
    ARS: {},
    CGC: {},
    PSG: {},
  },
  defaultLanguage: 'EN',
  profitThresholds: { green: 50, yellow: 25, highlightGrade: 10 },
  globalCustomGradingFee: null,
  // Known PSG affiliate codes, seeded disabled — enable/edit in Settings.
  promoCodes: [
    { id: 'psg-psasux', code: 'PSASUX', company: 'PSG', serviceLevel: 'standard', type: 'flat', value: 17, enabled: false },
    { id: 'psg-express20', code: 'EXPRESS20', company: 'PSG', serviceLevel: 'express', type: 'flat', value: 20, enabled: false },
  ],
  feePresets: [],
  deductRawFromProfit: true,
  skipUnpricedCards: false,
};
