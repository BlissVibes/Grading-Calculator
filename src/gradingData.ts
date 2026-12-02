import type { CompanyFeeStructure } from './types';

// ───── PSA Fee Structure ─────
// Source: PSA official pricing (psacard.com/services/tradingcardgrading),
// verified December 2026.
// NOTE: PSA does NOT charge a flat additive "upcharge". Instead, the service
// level is gated by the card's value: if a card's post-grade value exceeds the
// value cap of the tier it was submitted under, PSA re-tiers it and you pay the
// DIFFERENCE in price between tiers. That tier-bump upcharge is computed in
// gradingCalculator (estimatePsaUpcharge / per-grade upcharge), so the
// valueUpcharges array below is intentionally zeroed for PSA.

export const PSA_FEES: CompanyFeeStructure = {
  company: 'PSA',
  serviceLevels: [
    {
      id: 'value-bulk',
      name: 'Bulk (Collectors Club)',
      baseFee: 31.99,
      turnaround: '90-110 business days',
      minCards: 15,
      maxDeclaredValue: 500,
    },
    {
      id: 'value',
      name: 'Value',
      baseFee: 39.99,
      turnaround: '75-85 business days',
      maxDeclaredValue: 500,
    },
    {
      id: 'standard',
      name: 'Standard',
      baseFee: 59.99,
      turnaround: '60-70 business days',
      maxDeclaredValue: 1000,
    },
    {
      id: 'priority',
      name: 'Priority',
      baseFee: 79.99,
      turnaround: '40-50 business days',
      maxDeclaredValue: 1500,
    },
    {
      id: 'express',
      name: 'Express',
      baseFee: 199,
      turnaround: '20-30 business days',
      maxDeclaredValue: 2500,
    },
    {
      id: 'super-express',
      name: 'Super Express',
      baseFee: 349,
      turnaround: '10-15 business days',
      maxDeclaredValue: 5000,
    },
    {
      id: 'premier',
      name: 'Premier',
      baseFee: 599,
      turnaround: '7-10 business days',
      maxDeclaredValue: 10000,
    },
    {
      id: 'premium-1',
      name: 'Premium 1',
      baseFee: 999,
      turnaround: '5-7 business days',
      maxDeclaredValue: 25000,
    },
  ],
  // PSA upcharges are tier-bumps, not flat fees — see note above. Zeroed here.
  valueUpcharges: [
    { minValue: 0, maxValue: null, fee: 0 },
  ],
  shippingEstimate: 19.99,
  pricingUrl: 'https://www.psacard.com/services/tradingcardgrading',
};

// Tiers PSA actually re-bills a card to when its value exceeds the submitted
// tier's cap. Excludes the club-only "Bulk" discount — a re-tier always lands
// on the cheapest STANDARD tier whose cap covers the value. Ordered by cap.
export const PSA_RETIER_LADDER: { id: string; name: string; baseFee: number; maxValue: number }[] = [
  { id: 'value', name: 'Value', baseFee: 39.99, maxValue: 500 },
  { id: 'standard', name: 'Standard', baseFee: 59.99, maxValue: 1000 },
  { id: 'priority', name: 'Priority', baseFee: 79.99, maxValue: 1500 },
  { id: 'express', name: 'Express', baseFee: 199, maxValue: 2500 },
  { id: 'super-express', name: 'Super Express', baseFee: 349, maxValue: 5000 },
  { id: 'premier', name: 'Premier', baseFee: 599, maxValue: 10000 },
  { id: 'premium-1', name: 'Premium 1', baseFee: 999, maxValue: 25000 },
];

// ───── TAG Fee Structure ─────
// Technical Authentication & Grading (taggrading.com/pages/pricing, Dec 2026)

export const TAG_FEES: CompanyFeeStructure = {
  company: 'TAG',
  serviceLevels: [
    {
      id: 'value',
      name: 'Value',
      baseFee: 29.95,
      turnaround: '90 business days',
      minCards: 10,
      maxDeclaredValue: 250,
    },
    {
      id: 'base',
      name: 'Base',
      baseFee: 39.95,
      turnaround: '60 business days',
      minCards: 5,
      maxDeclaredValue: 500,
    },
    {
      id: 'standard',
      name: 'Standard',
      baseFee: 59.95,
      turnaround: '45 business days',
      maxDeclaredValue: 1000,
    },
    {
      id: 'priority',
      name: 'Priority',
      baseFee: 79.95,
      turnaround: '30 business days',
      maxDeclaredValue: 1500,
    },
    {
      id: 'express',
      name: 'Express',
      baseFee: 149.95,
      turnaround: '10 business days',
      maxDeclaredValue: 2500,
    },
    {
      id: 'premier',
      name: 'Premier',
      baseFee: 299.95,
      turnaround: '3-5 business days',
      maxDeclaredValue: 5000,
    },
  ],
  // TAG prices by service tier only — no separate value-based upcharges.
  valueUpcharges: [
    { minValue: 0, maxValue: null, fee: 0 },
  ],
  shippingEstimate: 12,
  pricingUrl: 'https://taggrading.com/pages/pricing',
};

// ───── Beckett (BGS/BVG) Fee Structure ─────
// Source: beckett.com/grading (verified December 2026).

export const BECKETT_FEES: CompanyFeeStructure = {
  company: 'Beckett',
  serviceLevels: [
    {
      id: 'base-no-subgrades',
      name: 'Base (No Subgrades)',
      baseFee: 14.95,
      turnaround: '90+ business days',
    },
    {
      id: 'base-subgrades',
      name: 'Base (Subgrades)',
      baseFee: 17.95,
      turnaround: '90+ business days',
    },
    {
      id: 'standard',
      name: 'Standard',
      baseFee: 34.95,
      turnaround: '45 business days',
    },
    {
      id: 'express',
      name: 'Express',
      baseFee: 79.95,
      turnaround: '15 business days',
    },
    {
      id: 'priority',
      name: 'Priority',
      baseFee: 124.95,
      turnaround: '5 business days',
    },
  ],
  // BGS prices by service tier with no separate value-based upcharges.
  valueUpcharges: [
    { minValue: 0, maxValue: null, fee: 0 },
  ],
  shippingEstimate: 15,
  pricingUrl: 'https://www.beckett.com/grading',
};

// ───── ARS (Authentic Restoration & Sealing) Fee Structure ─────

export const ARS_FEES: CompanyFeeStructure = {
  company: 'ARS',
  serviceLevels: [
    {
      id: 'bulk',
      name: 'Bulk',
      baseFee: 15,
      turnaround: '90+ business days',
      minCards: 25,
      maxDeclaredValue: 499,
    },
    {
      id: 'standard',
      name: 'Standard',
      baseFee: 25,
      turnaround: '45 business days',
      maxDeclaredValue: 499,
    },
    {
      id: 'express',
      name: 'Express',
      baseFee: 50,
      turnaround: '15 business days',
      maxDeclaredValue: 999,
    },
    {
      id: 'premium',
      name: 'Premium',
      baseFee: 100,
      turnaround: '5 business days',
      maxDeclaredValue: 2499,
    },
  ],
  // ARS prices by declared-value tier (getEligibleTier steps cards up to the
  // covering tier), so no separate additive flat upcharge is applied.
  valueUpcharges: [
    { minValue: 0, maxValue: null, fee: 0 },
  ],
  shippingEstimate: 12,
  pricingUrl: 'https://www.arsgrading.com/pricing',
};

// ───── CGC Fee Structure ─────
// Source: cgccards.com/submit/services-fees/cgc-grading/ (verified Dec 2026)

export const CGC_FEES: CompanyFeeStructure = {
  company: 'CGC',
  serviceLevels: [
    {
      id: 'bulk',
      name: 'Bulk',
      baseFee: 17,
      turnaround: '150 business days',
      minCards: 25,
      maxDeclaredValue: 500,
    },
    {
      id: 'economy',
      name: 'Economy',
      baseFee: 20,
      turnaround: '90 business days',
      maxDeclaredValue: 1000,
    },
    {
      id: 'standard',
      name: 'Standard',
      baseFee: 55,
      turnaround: '10 business days',
      maxDeclaredValue: 3000,
    },
    {
      id: 'express',
      name: 'Express',
      baseFee: 100,
      turnaround: '5 business days',
      maxDeclaredValue: 10000,
    },
    {
      id: 'walk-through',
      name: 'WalkThrough',
      baseFee: 300,
      turnaround: '2 business days',
      maxDeclaredValue: 100000,
    },
  ],
  // CGC upcharges are tier-bumps (moving a card to a higher tier if FMV exceeds
  // the tier's max value and billing the difference), computed via CGC_RETIER_LADDER.
  valueUpcharges: [
    { minValue: 0, maxValue: null, fee: 0 },
  ],
  shippingEstimate: 14,
  pricingUrl: 'https://www.cgccards.com/submit/services-fees/cgc-grading/',
};

// Tiers CGC re-bills a card to when its FMV exceeds the submitted tier's cap.
// Above $100,000, CGC charges Unlimited Value ($300 + 1% FMV).
export const CGC_RETIER_LADDER: { id: string; name: string; baseFee: number; maxValue: number }[] = [
  { id: 'economy', name: 'Economy', baseFee: 20, maxValue: 1000 },
  { id: 'standard', name: 'Standard', baseFee: 55, maxValue: 3000 },
  { id: 'express', name: 'Express', baseFee: 100, maxValue: 10000 },
  { id: 'walk-through', name: 'WalkThrough', baseFee: 300, maxValue: 100000 },
];

// ───── PSG (Premier Card Grading) Fee Structure ─────
// Source: premiercardgrading.com/pages/pricing-services (verified Dec 2026).
// Flat per-card pricing with no value-based upcharges — only insurance caps
// differ by tier.

export const PSG_FEES: CompanyFeeStructure = {
  company: 'PSG',
  serviceLevels: [
    {
      id: 'bulk',
      name: 'Bulk 50+',
      baseFee: 14.95,
      turnaround: '40-60 business days',
      minCards: 50,
      maxDeclaredValue: 250,
    },
    {
      id: 'standard',
      name: 'Standard',
      baseFee: 19.95,
      turnaround: '20-30 business days',
      maxDeclaredValue: 250,
    },
    {
      id: 'express',
      name: 'Express',
      baseFee: 49.95,
      turnaround: '7-10 business days',
      maxDeclaredValue: 10000,
    },
  ],
  // PSG has no value-based upcharges — flat fee regardless of card value.
  valueUpcharges: [
    { minValue: 0, maxValue: null, fee: 0 },
  ],
  pricingUrl: 'https://premiercardgrading.com/pages/pricing-services',
};

// ───── All companies map ─────

import type { GradingCompany } from './types';

export const COMPANY_FEES: Record<GradingCompany, CompanyFeeStructure> = {
  PSA: PSA_FEES,
  TAG: TAG_FEES,
  Beckett: BECKETT_FEES,
  ARS: ARS_FEES,
  CGC: CGC_FEES,
  PSG: PSG_FEES,
};
