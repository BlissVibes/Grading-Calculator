import type {
  GradingCard,
  GradingCompany,
  GradeNumber,
  GradeResult,
  CardCalculation,
  CompanyComparisonResult,
  AppSettings,
} from './types';
import { COMPANY_FEES, PSA_RETIER_LADDER, CGC_RETIER_LADDER } from './gradingData';
import { TEN_VARIANT_COMPANY, COMPANY_STANDARD_TEN } from './types';
import type { TenVariantKey } from './types';
import type { ServiceLevel } from './types';

// Which "10" price a card is valued at under a given grader:
//  • an explicit pick (card.tenVariant) wins when it belongs to that grader
//    ('psa10' = the plain PSA 10 price, usable under any grader);
//  • otherwise the grader's own standard 10 (BGS 10 for Beckett, TAG 10 for
//    TAG) when the lookup found a price for it;
//  • otherwise null = the plain grade-10 value (PSA 10).
export function resolveTenVariant(card: GradingCard, company?: GradingCompany): TenVariantKey | null {
  if (card.tenVariant === 'psa10') return null;
  if (card.tenVariant) {
    const variantCompany = TEN_VARIANT_COMPANY[card.tenVariant];
    if (variantCompany && variantCompany === company) return card.tenVariant;
  }
  const auto = company ? COMPANY_STANDARD_TEN[company] : undefined;
  if (auto && (card.tenVariants?.[auto] ?? 0) > 0) return auto;
  return null;
}

// Grade value used in calculations. For grade 10, value the card at the "10"
// that matches the grader it is being valued under (see resolveTenVariant), so
// a Beckett card is priced at BGS 10 rather than PSA 10. A premium "10+" only
// counts for its own grader.
export function effectiveGradeValue(
  card: GradingCard,
  grade: GradeNumber,
  company?: GradingCompany,
): number {
  if (grade === 10) {
    const key = resolveTenVariant(card, company);
    if (key) return card.tenVariants?.[key] ?? card.gradeValues[10] ?? 0;
    return card.gradeValues[10] ?? 0;
  }
  return card.gradeValues[grade] ?? 0;
}

// A card with no graded price at any grade (lookup found nothing, or nothing
// entered) — there is no sale value to grade toward, so its fees are noise in
// the totals when "Skip unpriced cards" is on.
export function hasAnyPrice(card: GradingCard): boolean {
  if (Object.values(card.gradeValues ?? {}).some((v) => (v ?? 0) > 0)) return true;
  if (Object.values(card.tenVariants ?? {}).some((v) => (v ?? 0) > 0)) return true;
  return false;
}

// ───── Fee Calculation ─────

function getUpcharge(company: GradingCompany, declaredValue: number): number {
  const fees = COMPANY_FEES[company];
  for (const tier of fees.valueUpcharges) {
    if (declaredValue >= tier.minValue && (tier.maxValue === null || declaredValue <= tier.maxValue)) {
      return tier.fee;
    }
  }
  return 0;
}

export function getServiceLevels(company: GradingCompany, settings: AppSettings): ServiceLevel[] {
  const override = settings.feeOverrides[company];
  return override?.serviceLevels ?? COMPANY_FEES[company].serviceLevels;
}

function getSelectedTier(company: GradingCompany, serviceLevelId: string, settings: AppSettings): ServiceLevel {
  const levels = getServiceLevels(company, settings);
  return levels.find((l) => l.id === serviceLevelId) ?? levels[0];
}

// Value used to check whether a card exceeds a service tier's maxDeclaredValue:
// the highest of raw price, price paid, and expected value at the card's target grade.
export function getCardMaxValue(
  card: GradingCard,
  company: GradingCompany,
  settings: AppSettings,
): number {
  const topVisible = settings.visibleGrades[settings.visibleGrades.length - 1] ?? 10;
  const targetGrade = card.targetGrade ?? topVisible;
  const expectedVal = effectiveGradeValue(card, targetGrade, company);
  return Math.max(card.rawPrice || 0, card.pricePaid || 0, expectedVal);
}

// True when a tier's maxDeclaredValue is below the card's value AND there is a
// higher-cap (or uncapped) tier available for that company.
export function isTierBlockedForValue(
  tier: ServiceLevel,
  cardMaxValue: number,
  levels: ServiceLevel[],
): boolean {
  if (tier.maxDeclaredValue == null || cardMaxValue <= tier.maxDeclaredValue) return false;
  return levels.some(
    (l) => l.maxDeclaredValue == null || l.maxDeclaredValue > tier.maxDeclaredValue!,
  );
}

// Resolve the tier a card can actually use: if the requested tier's max value
// is below the card's value, step up to the cheapest tier whose cap covers it.
export function getEligibleTier(
  company: GradingCompany,
  requestedTierId: string,
  cardMaxValue: number,
  settings: AppSettings,
): ServiceLevel {
  const levels = getServiceLevels(company, settings);
  const requested = levels.find((l) => l.id === requestedTierId) ?? levels[0];
  if (!isTierBlockedForValue(requested, cardMaxValue, levels)) return requested;
  const covering = levels.filter((l) => l.maxDeclaredValue == null || l.maxDeclaredValue >= cardMaxValue);
  if (covering.length > 0) {
    return covering.reduce((best, cur) => (cur.baseFee < best.baseFee ? cur : best), covering[0]);
  }
  return levels.reduce(
    (best, cur) => ((cur.maxDeclaredValue ?? Infinity) > (best.maxDeclaredValue ?? Infinity) ? cur : best),
    levels[levels.length - 1],
  );
}

function getBaseFee(company: GradingCompany, serviceLevelId: string, settings: AppSettings): number {
  return getSelectedTier(company, serviceLevelId, settings).baseFee;
}

// Resolve the grading fee actually charged for a card, honoring custom-price
// precedence: card's fee preset (live price) > card's own custom price >
// global custom price > card's own tier > global default tier.
// The global custom price deliberately beats a per-card TIER: "Apply to All"
// stamps the default tier onto every card, and the global flat price must still
// take effect afterwards (it used to be silently ignored for those cards).
export function getEffectiveGradingFee(
  card: GradingCard,
  company: GradingCompany,
  serviceLevelId: string,
  settings: AppSettings,
): number {
  // An explicit per-card price is taken as-is (no promo applied on top).
  const preset = card.feePresetId ? (settings.feePresets ?? []).find((p) => p.id === card.feePresetId) : undefined;
  if (preset) return Math.max(0, preset.price);
  if (card.customGradingFee != null) return Math.max(0, card.customGradingFee);
  if (settings.globalCustomGradingFee != null) return Math.max(0, settings.globalCustomGradingFee);
  return applyPromo(company, serviceLevelId, getBaseFee(company, serviceLevelId, settings), settings);
}

// Convenience for the UI: the fee a card is charged right now, plus where it
// came from, without needing a full calculation.
export type FeeSource = 'preset' | 'card' | 'global' | 'tier';
export function describeGradingFee(card: GradingCard, settings: AppSettings): { fee: number; source: FeeSource; label: string } {
  const company = card.company ?? settings.defaultCompany ?? 'PSA';
  const requestedTierId = card.serviceLevel ?? settings.defaultServiceLevel[company];
  const cardMaxVal = getCardMaxValue(card, company, settings);
  const eligibleTier = getEligibleTier(company, requestedTierId, cardMaxVal, settings);
  const fee = getEffectiveGradingFee(card, company, eligibleTier.id, settings);
  const preset = card.feePresetId ? (settings.feePresets ?? []).find((p) => p.id === card.feePresetId) : undefined;
  if (preset) return { fee, source: 'preset', label: preset.name };
  if (card.customGradingFee != null) return { fee, source: 'card', label: 'Custom price' };
  if (settings.globalCustomGradingFee != null) return { fee, source: 'global', label: 'Global custom price' };
  return { fee, source: 'tier', label: eligibleTier.name };
}

// Apply the best matching enabled promo code to a grader's fee. A code matches
// by company and (tier or any-tier); flat codes set the price, percent codes
// take a % off. When several match, the lowest resulting fee wins.
function applyPromo(
  company: GradingCompany,
  serviceLevelId: string,
  baseFee: number,
  settings: AppSettings,
): number {
  const matches = (settings.promoCodes ?? []).filter(
    (p) => p.enabled && p.company === company && (p.serviceLevel == null || p.serviceLevel === serviceLevelId),
  );
  let best = baseFee;
  for (const p of matches) {
    const fee = p.type === 'flat'
      ? Math.max(0, p.value)
      : baseFee * (1 - Math.min(100, Math.max(0, p.value)) / 100);
    if (fee < best) best = fee;
  }
  return best;
}

// ───── PSA tier-bump upcharge ─────
// PSA re-bills a card to the cheapest STANDARD tier whose value cap covers the
// card's (post-grade) value; you pay the difference vs. the tier you submitted
// under. Only triggers when the value exceeds the submitted tier's cap.

function psaRequiredTier(value: number) {
  for (const t of PSA_RETIER_LADDER) {
    if (value <= t.maxValue) return t;
  }
  return PSA_RETIER_LADDER[PSA_RETIER_LADDER.length - 1];
}

function psaUpcharge(value: number, selectedTier: ServiceLevel): number {
  const cap = selectedTier.maxDeclaredValue;
  if (!cap || value <= cap) return 0;
  return Math.max(0, psaRequiredTier(value).baseFee - selectedTier.baseFee);
}

function cgcUpcharge(value: number, selectedTier: ServiceLevel): number {
  const cap = selectedTier.maxDeclaredValue;
  if (!cap || value <= cap) return 0;
  if (value > 100000) {
    return Math.max(0, 300 + value * 0.01 - selectedTier.baseFee);
  }
  const req = CGC_RETIER_LADDER.find((t) => value <= t.maxValue) ?? CGC_RETIER_LADDER[CGC_RETIER_LADDER.length - 1];
  return Math.max(0, req.baseFee - selectedTier.baseFee);
}

// Upcharge for a given grade value: PSA and CGC use the tier-bump model (based
// on graded FMV); Beckett, TAG, and PSG have no value upcharges; ARS uses its
// declared-value schedule.
function upchargeFor(
  company: GradingCompany,
  gradeValue: number,
  declaredValue: number,
  selectedTier: ServiceLevel,
): number {
  if (company === 'PSA') return psaUpcharge(gradeValue, selectedTier);
  if (company === 'CGC') return cgcUpcharge(gradeValue, selectedTier);
  return getUpcharge(company, declaredValue);
}

function getScoringFee(company: GradingCompany, scoring: boolean): number {
  if (!scoring) return 0;
  const fees = COMPANY_FEES[company];
  if (!fees.scoringOptions || fees.scoringOptions.length === 0) return 0;
  return fees.scoringOptions[0].additionalFee;
}

// ───── Single Card Calculation ─────

export function calculateCard(
  card: GradingCard,
  settings: AppSettings,
): CardCalculation | null {
  // Cards marked "No Grading" are excluded from calculations
  if (card.noGrading) return null;

  const company = card.company ?? settings.defaultCompany ?? 'PSA';
  const requestedTierId = card.serviceLevel ?? settings.defaultServiceLevel[company];
  const cardMaxVal = getCardMaxValue(card, company, settings);
  const selectedTier = getEligibleTier(company, requestedTierId, cardMaxVal, settings);
  const serviceLevelId = selectedTier.id;

  const grades: GradeResult[] = [];

  // Cost basis: pricePaid overrides rawPrice when present
  const costBasis = card.pricePaid || card.rawPrice || 0;
  // Declared value for non-PSA upcharge: raw market value at submission
  const declaredValue = card.rawPrice || card.pricePaid || 0;
  const baseFee = getEffectiveGradingFee(card, company, serviceLevelId, settings);
  const scoringFee = getScoringFee(company, card.scoring);
  // Upcharge owed now, based on the card's present (raw) value — i.e. the
  // upcharge that applies even if the card doesn't grade up. Potential
  // (top-grade) upcharge lives per-grade in the results below.
  const currentUpcharge = upchargeFor(company, declaredValue, declaredValue, selectedTier);

  // Compute the visible grades plus the card's target grade (so totals can use
  // a target grade that isn't one of the visible columns).
  const gradesToCompute = [...new Set([
    ...settings.visibleGrades,
    ...(card.targetGrade != null ? [card.targetGrade] : []),
  ])].sort((a, b) => a - b);

  for (const grade of gradesToCompute) {
    const expectedPrice = effectiveGradeValue(card, grade, company);
    // PSA's upcharge depends on the graded value, so it varies per grade.
    const upcharge = upchargeFor(company, expectedPrice, declaredValue, selectedTier);
    const totalCost = baseFee + upcharge + scoringFee;
    const profit = expectedPrice - costBasis - totalCost;
    const multiplier = costBasis > 0 ? profit / costBasis : 0;

    grades.push({
      grade,
      expectedPrice,
      gradingFee: baseFee,
      upcharge,
      totalCost,
      profit,
      multiplier,
    });
  }

  return {
    cardId: card.id,
    company,
    serviceLevel: serviceLevelId,
    grades,
    currentUpcharge,
  };
}

// ───── Batch Calculation ─────

export function calculateAll(
  cards: GradingCard[],
  settings: AppSettings,
): CardCalculation[] {
  return cards
    .map((card) => calculateCard(card, settings))
    .filter((c): c is CardCalculation => c !== null);
}

// ───── PSA Top-Grade Upcharge Estimate ─────

export interface PsaUpchargeEstimate {
  topGradeValue: number;     // highest expected value across visible grades
  selectedTierName: string;  // tier the card is currently submitted under
  requiredTierName: string;  // cheapest tier whose cap covers the top-grade value
  upcharge: number;          // extra $ charged at the selected tier (0 if covered)
  avoidedUpcharge: number;   // upcharge spared by sitting at a covering tier (vs the cheapest tier)
  overpay: number;           // $ paid above the required tier (selected tier higher than needed)
  recommend: boolean;        // true → worth bumping up to the required tier
  recommendedTierName: string;
}

// Estimate the PSA upcharge picture for a card at its top visible grade:
//  • upcharge          — extra you'd pay if you under-tiered the card
//  • avoidedUpcharge   — the upcharge you've *dodged* by submitting at a tier
//                        that already covers the value (shows the tier's worth)
//  • overpay           — you picked a tier pricier than the value needs
export function estimatePsaUpcharge(
  card: GradingCard,
  settings: AppSettings,
): PsaUpchargeEstimate | null {
  if (card.noGrading) return null;
  const company = card.company ?? settings.defaultCompany ?? 'PSA';
  if (company !== 'PSA') return null;

  const requestedTierId = card.serviceLevel ?? settings.defaultServiceLevel[company];
  const cardMaxVal = getCardMaxValue(card, company, settings);
  const selectedTier = getEligibleTier(company, requestedTierId, cardMaxVal, settings);

  const topGradeValue = Math.max(0, ...settings.visibleGrades.map((g) => card.gradeValues[g] ?? 0));
  if (topGradeValue <= 0) return null;

  const required = psaRequiredTier(topGradeValue);
  const upcharge = psaUpcharge(topGradeValue, selectedTier);

  // Baseline = cheapest standard tier (Value). The upcharge it would incur is
  // the "potential" upcharge; if the selected tier dodges it, that's the value
  // of having picked the higher tier (same total cost, faster, no surprise bill).
  const valueTier = getSelectedTier(company, 'value', settings);
  const baselineUpcharge = psaUpcharge(topGradeValue, valueTier);

  const overpay = Math.max(0, selectedTier.baseFee - required.baseFee);
  const avoidedUpcharge = upcharge === 0 && overpay === 0 ? baselineUpcharge : 0;

  // Recommend bumping up when the projected value would be upcharged into
  // Express territory or beyond anyway — the upcharge ~ the cost of Express, so
  // the faster turnaround is effectively free.
  const EXPRESS_FEE = 199;
  const recommend = required.baseFee >= EXPRESS_FEE && required.baseFee > selectedTier.baseFee;

  return {
    topGradeValue,
    selectedTierName: selectedTier.name,
    requiredTierName: required.name,
    upcharge,
    avoidedUpcharge,
    overpay,
    recommend,
    recommendedTierName: required.name,
  };
}

// ───── Company Comparison ─────

export function compareCompanies(
  card: GradingCard,
  grade: GradeNumber,
  settings: AppSettings,
): CompanyComparisonResult[] {
  const costBasis = card.pricePaid || card.rawPrice || 0;
  const declaredValue = card.rawPrice || card.pricePaid || 0;
  const deductRaw = settings.deductRawFromProfit ?? true;
  const cardCompany = card.company ?? settings.defaultCompany ?? 'PSA';

  return (['PSA', 'TAG', 'Beckett', 'ARS', 'CGC', 'PSG'] as GradingCompany[]).map((company) => {
    // Value per candidate grader: a premium "10+" only counts for its own grader.
    const expectedPrice = effectiveGradeValue(card, grade, company);
    const isCardsOwnCompany = company === cardCompany;
    const requestedTierId = (isCardsOwnCompany && card.serviceLevel) || settings.defaultServiceLevel[company];
    const cardMaxVal = Math.max(card.rawPrice || 0, card.pricePaid || 0, expectedPrice);
    const selectedTier = getEligibleTier(company, requestedTierId, cardMaxVal, settings);
    const baseFee = isCardsOwnCompany
      ? getEffectiveGradingFee(card, company, selectedTier.id, settings)
      : settings.globalCustomGradingFee != null
        ? Math.max(0, settings.globalCustomGradingFee)
        : applyPromo(company, selectedTier.id, selectedTier.baseFee, settings);
    const upcharge = upchargeFor(company, expectedPrice, declaredValue, selectedTier);
    const scoringFee = company === 'TAG' && card.scoring ? getScoringFee(company, true) : 0;
    const totalCost = baseFee + upcharge + scoringFee;
    const profit = expectedPrice - (deductRaw ? costBasis : 0) - totalCost;
    const multiplier = costBasis > 0 ? profit / costBasis : 0;

    return {
      company,
      serviceLevel: selectedTier.name,
      totalFees: baseFee + scoringFee,
      totalUpcharges: upcharge,
      totalCost,
      totalProfit: profit,
      averageMultiplier: multiplier,
    };
  });
}

// ───── Batch Company Comparison ─────

export function compareBatchCompanies(
  cards: GradingCard[],
  grade: GradeNumber | 'expected',
  settings: AppSettings,
): CompanyComparisonResult[] {
  const deductRaw = settings.deductRawFromProfit ?? true;
  const skipUnpriced = settings.skipUnpricedCards === true;
  const topVisible: GradeNumber = settings.visibleGrades.length > 0
    ? (Math.max(...settings.visibleGrades) as GradeNumber)
    : 10;

  return (['PSA', 'TAG', 'Beckett', 'ARS', 'CGC', 'PSG'] as GradingCompany[]).map((company) => {
    const defaultTierId = settings.defaultServiceLevel[company];
    const defaultTierName = getSelectedTier(company, defaultTierId, settings).name;

    let totalFees = 0;
    let totalUpcharges = 0;
    let totalCost = 0;
    let totalProfit = 0;
    let totalRawCost = 0;

    for (const card of cards) {
      if (card.noGrading || !card.includeInTotal) continue;
      if (skipUnpriced && !hasAnyPrice(card)) continue;

      const cardGrade = grade === 'expected' ? (card.targetGrade ?? topVisible) : grade;
      const expectedPrice = effectiveGradeValue(card, cardGrade, company);
      const qty = card.quantity;
      const costBasis = card.pricePaid || card.rawPrice || 0;
      const declaredValue = card.rawPrice || card.pricePaid || 0;

      const cardCompany = card.company ?? settings.defaultCompany ?? 'PSA';
      const isCardsOwnCompany = company === cardCompany;
      const requestedTierId = (isCardsOwnCompany && card.serviceLevel) || defaultTierId;
      const cardMaxVal = Math.max(card.rawPrice || 0, card.pricePaid || 0, expectedPrice);
      const selectedTier = getEligibleTier(company, requestedTierId, cardMaxVal, settings);

      const baseFee = isCardsOwnCompany
        ? getEffectiveGradingFee(card, company, selectedTier.id, settings)
        : settings.globalCustomGradingFee != null
          ? Math.max(0, settings.globalCustomGradingFee)
          : applyPromo(company, selectedTier.id, selectedTier.baseFee, settings);
      const upcharge = upchargeFor(company, expectedPrice, declaredValue, selectedTier);
      const scoringFee = company === 'TAG' && card.scoring ? getScoringFee(company, true) : 0;
      const cost = baseFee + upcharge + scoringFee;
      const profit = expectedPrice - (deductRaw ? costBasis : 0) - cost;

      totalFees += (baseFee + scoringFee) * qty;
      totalUpcharges += upcharge * qty;
      totalCost += cost * qty;
      totalProfit += profit * qty;
      totalRawCost += costBasis * qty;
    }

    return {
      company,
      serviceLevel: defaultTierName,
      totalFees,
      totalUpcharges,
      totalCost,
      totalProfit,
      averageMultiplier: totalRawCost > 0 ? totalProfit / totalRawCost : 0,
    };
  });
}
