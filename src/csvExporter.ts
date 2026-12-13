import type { GradingCard, CardCalculation, GradeNumber, AppSettings, Submission } from './types';
import { COMPANY_LABELS, TEN_VARIANTS } from './types';
import { hasAnyPrice, resolveTenVariant, describeGradingFee, effectiveGradeValue } from './gradingCalculator';

// ───── Sort Options ─────

export type ExportSortKey =
  | 'g10-price' | 'g9-price'
  | 'g10-profit' | 'g9-profit'
  | 'g10-mult' | 'g9-mult'
  | 'name' | 'paid' | 'raw';

export const EXPORT_SORT_OPTIONS: { key: ExportSortKey; label: string }[] = [
  { key: 'g10-price', label: 'Grade 10 Price (high → low)' },
  { key: 'g10-profit', label: 'Grade 10 Profit (high → low)' },
  { key: 'g10-mult', label: 'Grade 10 Multiplier (high → low)' },
  { key: 'g9-price', label: 'Grade 9 Price (high → low)' },
  { key: 'g9-profit', label: 'Grade 9 Profit (high → low)' },
  { key: 'g9-mult', label: 'Grade 9 Multiplier (high → low)' },
  { key: 'raw', label: 'Raw Price (high → low)' },
  { key: 'paid', label: 'Price Paid (high → low)' },
  { key: 'name', label: 'Card Name (A → Z)' },
];

// ───── Sort Logic ─────

function sortCards(
  cards: GradingCard[],
  calcs: CardCalculation[],
  sortKey: ExportSortKey,
): GradingCard[] {
  const calcMap = new Map(calcs.map((c) => [c.cardId, c]));

  const getGrade = (cardId: string, grade: GradeNumber) =>
    calcMap.get(cardId)?.grades.find((g) => g.grade === grade);

  return [...cards].sort((a, b) => {
    switch (sortKey) {
      case 'g10-price': return (b.gradeValues[10] ?? 0) - (a.gradeValues[10] ?? 0);
      case 'g9-price': return (b.gradeValues[9] ?? 0) - (a.gradeValues[9] ?? 0);
      case 'g10-profit': return (getGrade(b.id, 10)?.profit ?? 0) - (getGrade(a.id, 10)?.profit ?? 0);
      case 'g9-profit': return (getGrade(b.id, 9)?.profit ?? 0) - (getGrade(a.id, 9)?.profit ?? 0);
      case 'g10-mult': return (getGrade(b.id, 10)?.multiplier ?? 0) - (getGrade(a.id, 10)?.multiplier ?? 0);
      case 'g9-mult': return (getGrade(b.id, 9)?.multiplier ?? 0) - (getGrade(a.id, 9)?.multiplier ?? 0);
      case 'raw': return (b.rawPrice ?? 0) - (a.rawPrice ?? 0);
      case 'paid': return (b.pricePaid ?? 0) - (a.pricePaid ?? 0);
      case 'name': return a.cardName.localeCompare(b.cardName);
      default: return 0;
    }
  });
}

// ───── CSV Escape ─────

function esc(value: string | number | undefined): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function money(n: number | undefined): string {
  return (n ?? 0).toFixed(2);
}

// ───── Export ─────

export function exportCSV(
  cards: GradingCard[],
  calcs: CardCalculation[],
  settings: AppSettings,
  sortKey: ExportSortKey = 'g10-price',
): string {
  const skipUnpriced = settings.skipUnpricedCards === true;
  const counted = cards.filter(
    (c) => !c.noGrading && c.includeInTotal && !(skipUnpriced && !hasAnyPrice(c)),
  );
  const calcMap = new Map(calcs.map((c) => [c.cardId, c]));
  const sorted = sortCards(counted, calcs, sortKey);

  const getGrade = (cardId: string, grade: GradeNumber) =>
    calcMap.get(cardId)?.grades.find((g) => g.grade === grade);

  // Collectr-compatible headers (these columns must stay in this order)
  const collectrHeaders = [
    'Product Name',
    'Category',
    'Set',
    'Card Number',
    'Average Cost Paid',
    'Market Price',
    'Quantity',
    'Notes',
  ];

  // Our extra headers (appended after Collectr columns — Collectr ignores these)
  const extraHeaders = [
    'Language',
    'Grade 9 Price',
    'Grade 10 Price',
    'Grade 9 Profit',
    'Grade 10 Profit',
    'Grade 9 Multiplier',
    'Grade 10 Multiplier',
    'Grading Company',
    'Service Level',
    'Grading Fee (G10)',
    'Upcharge (G10)',
    'Total Cost (G10)',
    'PriceCharting Match',
    'PriceCharting URL',
    'Pokemon Center',
  ];

  const allHeaders = [...collectrHeaders, ...extraHeaders];

  const rows = sorted.map((card) => {
    const g9 = getGrade(card.id, 9);
    const g10 = getGrade(card.id, 10);
    const calc = calcMap.get(card.id);
    const company = calc?.company ?? card.company ?? settings.defaultCompany ?? '';
    const serviceLevel = calc?.serviceLevel ?? card.serviceLevel ?? '';
    const deductRaw = settings.deductRawFromProfit ?? true;
    const rawCost = card.pricePaid || card.rawPrice || 0;
    const g9Profit = g9 ? g9.profit + (deductRaw ? 0 : rawCost) : 0;
    const g10Profit = g10 ? g10.profit + (deductRaw ? 0 : rawCost) : 0;
    const g9Mult = g9 && rawCost > 0 ? g9Profit / rawCost : 0;
    const g10Mult = g10 && rawCost > 0 ? g10Profit / rawCost : 0;
    const g10Price = company ? effectiveGradeValue(card, 10, company as GradingCard['company'] & string) : (card.gradeValues[10] ?? 0);

    // Collectr columns
    const collectrCols = [
      esc(card.cardName),
      esc(card.cardGame),
      esc(card.set),
      esc(card.cardNumber),
      money(card.pricePaid),
      money(card.rawPrice),
      String(card.quantity),
      esc(card.notes),
    ];

    // Our extra columns
    const extraCols = [
      esc(card.language || 'EN'),
      money(card.gradeValues[9]),
      money(g10Price),
      money(g9Profit),
      money(g10Profit),
      g9Mult.toFixed(2),
      g10Mult.toFixed(2),
      esc(company),
      esc(serviceLevel),
      money(g10?.gradingFee),
      money(g10?.upcharge),
      money(g10?.totalCost),
      esc(card.priceChartingTitle ?? ''),
      esc(card.priceChartingUrl ?? ''),
      card.pokemonCenter ? 'Yes' : '',
    ];

    return [...collectrCols, ...extraCols].join(',');
  });

  return [allHeaders.join(','), ...rows].join('\n');
}

// ───── Formatted Submissions Report CSV ─────

function currency(n: number): string {
  const clean = Math.abs(n) < 0.005 ? 0 : n;
  const abs = Math.abs(clean).toFixed(2);
  return clean < 0 ? `-$${abs}` : `$${abs}`;
}

function expectedGradeLabel(card: GradingCard, grade: GradeNumber, company: CardCalculation['company']): string {
  if (grade === 10) {
    const variant = resolveTenVariant(card, company);
    if (variant) {
      const found = TEN_VARIANTS.find((v) => v.key === variant);
      if (found) return found.label;
    }
  }
  return `Grade ${grade}`;
}

/**
 * Export all checked (included) submissions as a clean, spreadsheet-friendly
 * CSV report with a top Summary table + Grand Total, followed by an itemized
 * breakdown and Subtotal row for each submission.
 */
export function exportSubmissionsCSV(
  submissions: Submission[],
  cards: GradingCard[],
  calcs: CardCalculation[],
  settings: AppSettings,
): string {
  const calcMap = new Map(calcs.map((c) => [c.cardId, c]));
  const deductRaw = settings.deductRawFromProfit ?? true;
  const skipUnpriced = settings.skipUnpricedCards === true;

  const selectedSubs = submissions.filter((s) => s.includeInTotal !== false);

  interface CardRowData {
    card: GradingCard;
    companyLabel: string;
    tierLabel: string;
    gradeLabel: string;
    qty: number;
    pricePaid: number;
    rawValue: number;
    expectedValue: number;
    submissionFee: number;
    upcharge: number;
    gradingCost: number;
    profit: number;
    roi: string;
  }

  interface SubSection {
    sub: Submission;
    rows: CardRowData[];
    qty: number;
    pricePaid: number;
    rawValue: number;
    expectedValue: number;
    submissionFee: number;
    upcharge: number;
    gradingCost: number;
    profit: number;
  }

  const sections: SubSection[] = selectedSubs.map((sub) => {
    const subCards = cards.filter(
      (c) => c.submissionId === sub.id && c.includeInTotal && !(skipUnpriced && !hasAnyPrice(c)),
    );

    const rows: CardRowData[] = [];
    let qtySum = 0;
    let paidSum = 0;
    let rawSum = 0;
    let expValSum = 0;
    let subFeeSum = 0;
    let upchargeSum = 0;
    let costSum = 0;
    let profitSum = 0;

    for (const card of subCards) {
      const calc = calcMap.get(card.id);
      if (!calc) continue;
      const best = (card.targetGrade != null && calc.grades.find((g) => g.grade === card.targetGrade))
        || calc.grades[calc.grades.length - 1];
      if (!best) continue;

      const qty = card.quantity;
      const rawCost = card.pricePaid || card.rawPrice || 0;
      const pricePaid = card.pricePaid * qty;
      const rawValue = card.rawPrice * qty;
      const expectedValue = best.expectedPrice * qty;
      const submissionFee = (best.totalCost - best.upcharge) * qty;
      const upcharge = best.upcharge * qty;
      const gradingCost = best.totalCost * qty;
      const unitProfit = best.profit + (deductRaw ? 0 : rawCost);
      const profit = unitProfit * qty;
      const tierInfo = describeGradingFee(card, settings);
      const roiVal = rawCost > 0 ? unitProfit / rawCost : 0;

      qtySum += qty;
      paidSum += pricePaid;
      rawSum += rawValue;
      expValSum += expectedValue;
      subFeeSum += submissionFee;
      upchargeSum += upcharge;
      costSum += gradingCost;
      profitSum += profit;

      rows.push({
        card,
        companyLabel: COMPANY_LABELS[calc.company] ?? calc.company,
        tierLabel: tierInfo.label,
        gradeLabel: expectedGradeLabel(card, best.grade, calc.company),
        qty,
        pricePaid,
        rawValue,
        expectedValue,
        submissionFee,
        upcharge,
        gradingCost,
        profit,
        roi: rawCost > 0 ? `${roiVal.toFixed(2)}x` : '',
      });
    }

    return {
      sub,
      rows,
      qty: qtySum,
      pricePaid: paidSum,
      rawValue: rawSum,
      expectedValue: expValSum,
      submissionFee: subFeeSum,
      upcharge: upchargeSum,
      gradingCost: costSum,
      profit: profitSum,
    };
  });

  const dateStr = new Date().toISOString().slice(0, 10);
  const lines: string[] = [];

  // Report header
  lines.push([
    esc('Grading Submissions Report'),
    esc(`Exported ${dateStr}`),
    esc(`${sections.length} submission${sections.length !== 1 ? 's' : ''}`),
    esc(`Raw Cost Deducted: ${deductRaw ? 'Yes' : 'No'}`),
    esc(`Skip Unpriced: ${skipUnpriced ? 'Yes' : 'No'}`),
  ].join(','));
  lines.push('');

  // Top summary table
  lines.push(esc('SUMMARY'));
  lines.push([
    'Submission',
    'Default Grader',
    'Cards',
    'Price Paid',
    'Raw Value',
    'Expected Value',
    'Submission Fees',
    'Upcharges',
    'Total Grading Cost',
    'Expected Profit',
  ].join(','));

  let grandQty = 0;
  let grandPaid = 0;
  let grandRaw = 0;
  let grandExpVal = 0;
  let grandSubFee = 0;
  let grandUpcharge = 0;
  let grandCost = 0;
  let grandProfit = 0;

  for (const sec of sections) {
    grandQty += sec.qty;
    grandPaid += sec.pricePaid;
    grandRaw += sec.rawValue;
    grandExpVal += sec.expectedValue;
    grandSubFee += sec.submissionFee;
    grandUpcharge += sec.upcharge;
    grandCost += sec.gradingCost;
    grandProfit += sec.profit;

    lines.push([
      esc(sec.sub.name),
      esc(sec.sub.defaultCompany ? COMPANY_LABELS[sec.sub.defaultCompany] : 'None'),
      String(sec.qty),
      currency(sec.pricePaid),
      currency(sec.rawValue),
      currency(sec.expectedValue),
      currency(sec.submissionFee),
      currency(sec.upcharge),
      currency(sec.gradingCost),
      currency(sec.profit),
    ].join(','));
  }

  lines.push([
    esc('GRAND TOTAL'),
    '',
    String(grandQty),
    currency(grandPaid),
    currency(grandRaw),
    currency(grandExpVal),
    currency(grandSubFee),
    currency(grandUpcharge),
    currency(grandCost),
    currency(grandProfit),
  ].join(','));

  // Per-submission itemized tables
  const detailHeaders = [
    'Card Name',
    'Set',
    'Card #',
    'Game',
    'Lang',
    'Qty',
    'Grader',
    'Service Tier',
    'Expected Grade',
    'Price Paid',
    'Raw Value',
    'Expected Value',
    'Submission Fee',
    'Upcharge',
    'Grading Cost',
    'Expected Profit',
    'ROI',
    'Notes',
    'Grade 9 Value',
    'Grade 10 Value',
    'PriceCharting URL',
  ].join(',');

  for (const sec of sections) {
    lines.push('');
    const graderSuffix = sec.sub.defaultCompany ? ` (${COMPANY_LABELS[sec.sub.defaultCompany]})` : '';
    lines.push(esc(`${sec.sub.name}${graderSuffix}`));
    lines.push(detailHeaders);

    if (sec.rows.length === 0) {
      lines.push(esc('(No counted cards in this submission)'));
    } else {
      for (const r of sec.rows) {
        const g9 = r.card.gradeValues[9] ?? 0;
        const g10 = r.card.gradeValues[10] ?? 0;
        lines.push([
          esc(r.card.cardName),
          esc(r.card.set),
          esc(r.card.cardNumber),
          esc(r.card.cardGame),
          esc(r.card.language || 'EN'),
          String(r.qty),
          esc(r.companyLabel),
          esc(r.tierLabel),
          esc(r.gradeLabel),
          currency(r.pricePaid),
          currency(r.rawValue),
          currency(r.expectedValue),
          currency(r.submissionFee),
          currency(r.upcharge),
          currency(r.gradingCost),
          currency(r.profit),
          esc(r.roi),
          esc(r.card.notes),
          g9 > 0 ? currency(g9) : '',
          g10 > 0 ? currency(g10) : '',
          esc(r.card.priceChartingUrl ?? ''),
        ].join(','));
      }
    }

    lines.push([
      esc(`SUBTOTAL — ${sec.sub.name}`),
      '',
      '',
      '',
      '',
      String(sec.qty),
      '',
      '',
      '',
      currency(sec.pricePaid),
      currency(sec.rawValue),
      currency(sec.expectedValue),
      currency(sec.submissionFee),
      currency(sec.upcharge),
      currency(sec.gradingCost),
      currency(sec.profit),
      '',
      '',
      '',
      '',
      '',
    ].join(','));
  }

  // UTF-8 BOM so Excel displays accented characters (e.g. Pokémon) and em-dashes cleanly
  return '\uFEFF' + lines.join('\r\n');
}

// ───── Download trigger ─────

export function downloadCSV(csvContent: string, filename: string = 'grading-export.csv') {
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
