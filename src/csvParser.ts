import Papa from 'papaparse';
import type { GradingCard, GradingCompany, GradeNumber, Submission, TenVariantKey } from './types';
import { COMPANY_LABELS, GRADING_COMPANIES, TEN_VARIANTS, ALL_GRADES } from './types';
import { COMPANY_FEES } from './gradingData';
import { linkKey } from './priceLookup';

// ───── TCGPlayer set code → full name map ─────

const TCG_SET_CODES: Record<string, string> = {
  BS: 'Base Set', BS2: 'Base Set 2', JU: 'Jungle', FO: 'Fossil',
  TR: 'Team Rocket', G1: 'Gym Heroes', G2: 'Gym Challenge',
  N1: 'Neo Genesis', N2: 'Neo Discovery', N3: 'Neo Revelation', N4: 'Neo Destiny',
  LC: 'Legendary Collection', EX: 'Expedition Base Set', AQ: 'Aquapolis', SK: 'Skyridge',
  RS: 'EX Ruby & Sapphire', SS: 'EX Sandstorm', DR: 'EX Dragon',
  MA: 'EX Team Magma vs Team Aqua', HL: 'EX Hidden Legends',
  FL: 'EX FireRed & LeafGreen', TRR: 'EX Team Rocket Returns',
  DE: 'EX Deoxys', EM: 'EX Emerald', UF: 'EX Unseen Forces',
  DS: 'EX Delta Species', LM: 'EX Legend Maker', HP: 'EX Holon Phantoms',
  CG: 'EX Crystal Guardians', DF: 'EX Dragon Frontiers', PK: 'EX Power Keepers',
  DP: 'Diamond & Pearl', MT: 'Mysterious Treasures', SW: 'Secret Wonders',
  GE: 'Great Encounters', MD: 'Majestic Dawn', LA: 'Legends Awakened', SF: 'Stormfront',
  PL: 'Platinum', RR: 'Rising Rivals', SV: 'Supreme Victors', AR: 'Arceus',
  HS: 'HeartGold & SoulSilver', UL: 'Unleashed', UD: 'Undaunted',
  TM: 'Triumphant', CL: 'Call of Legends',
  BLW: 'Black & White', EPO: 'Emerging Powers', NVI: 'Noble Victories',
  NXD: 'Next Destinies', DEX: 'Dark Explorers', DRX: 'Dragons Exalted',
  BCR: 'Boundaries Crossed', PLS: 'Plasma Storm', PLF: 'Plasma Freeze',
  PLB: 'Plasma Blast', LTR: 'Legendary Treasures',
  XY: 'XY', FLF: 'Flashfire', FFI: 'Furious Fists', PHF: 'Phantom Forces',
  PRC: 'Primal Clash', DCR: 'Double Crisis', ROS: 'Roaring Skies',
  AOR: 'Ancient Origins', BKT: 'BREAKthrough', BKP: 'BREAKpoint',
  FCO: 'Fates Collide', STS: 'Steam Siege', EVO: 'Evolutions',
  SUM: 'Sun & Moon', GRI: 'Guardians Rising', BUS: 'Burning Shadows',
  SHF: 'Shining Legends', CIN: 'Crimson Invasion', UPR: 'Ultra Prism',
  FLI: 'Forbidden Light', CES: 'Celestial Storm', DRM: 'Dragon Majesty',
  LOT: 'Lost Thunder', TEU: 'Team Up', DET: 'Detective Pikachu',
  UNB: 'Unbroken Bonds', UNM: 'Unified Minds', HIF: 'Hidden Fates',
  CEC: 'Cosmic Eclipse',
  SSH: 'Sword & Shield', RCL: 'Rebel Clash', DAA: 'Darkness Ablaze',
  CPA: "Champion's Path", VIV: 'Vivid Voltage', SHF2: 'Shining Fates',
  BST: 'Battle Styles', CRE: 'Chilling Reign', EVS: 'Evolving Skies',
  CEL: 'Celebrations', FST: 'Fusion Strike', BRS: 'Brilliant Stars',
  ASR: 'Astral Radiance', PGO: 'Pokemon GO', LOR: 'Lost Origin',
  SIT: 'Silver Tempest', CRZ: 'Crown Zenith',
  SVI: 'Scarlet & Violet', PAL: 'Paldea Evolved', OBF: 'Obsidian Flames',
  MEW: '151', PAR: 'Paradox Rift', PAF: 'Paldean Fates',
  TEF: 'Temporal Forces', TWM: 'Twilight Masquerade', SFA: 'Shrouded Fable',
  SCR: 'Stellar Crown', SSP: 'Surging Sparks', PRE: 'Prismatic Evolutions',
  JTG: 'Journey Together',
};

function resolveSetCode(code: string): string {
  return TCG_SET_CODES[code] ?? code;
}

// ───── Format detection ─────

type ImportFormat =
  | 'submissions-report'
  | 'collectr'
  | 'tcgplayer-csv'
  | 'tcgplayer-text-prices'
  | 'tcgplayer-text-no-prices';

function detectFormat(content: string): ImportFormat {
  const trimmed = content.replace(/^\uFEFF/, '').trim();
  const firstLine = trimmed.split(/\r?\n/)[0].trim();

  if (firstLine.startsWith('Grading Submissions Report') || firstLine.startsWith('"Grading Submissions Report"')) {
    return 'submissions-report';
  }

  if (firstLine.includes('TCGplayer Id')) return 'tcgplayer-csv';

  if (
    firstLine.includes('Portfolio Name') ||
    (firstLine.includes('Product Name') && firstLine.includes('Category'))
  ) {
    return 'collectr';
  }

  if (/\$\d+(?:\.\d+)?\s+each/i.test(trimmed)) return 'tcgplayer-text-prices';

  if (/^\d+\s+.+\[[A-Za-z0-9-]+\]/m.test(trimmed)) return 'tcgplayer-text-no-prices';

  return 'collectr';
}

// ───── Helpers ─────

function detectCategory(row: Record<string, string>): string {
  const cat = row['Category'] || row['Product Line'] || '';
  if (!cat) return 'Pokémon';
  // Normalize common category names
  const lower = cat.toLowerCase();
  if (lower.includes('pokemon') || lower.includes('pokémon')) return 'Pokémon';
  if (lower.includes('magic')) return 'Magic: The Gathering';
  if (lower.includes('yu-gi-oh') || lower.includes('yugioh')) return 'Yu-Gi-Oh!';
  return cat;
}

function makeCard(overrides: Partial<GradingCard>): GradingCard {
  return {
    id: crypto.randomUUID(),
    cardName: '',
    cardGame: 'Pokémon',
    cardNumber: '',
    set: '',
    language: 'EN',
    pricePaid: 0,
    rawPrice: 0,
    gradeValues: {},
    quantity: 1,
    includeInTotal: true,
    company: null,
    serviceLevel: null,
    customGradingFee: null,
    noGrading: false,
    scoring: false,
    pokemonCenter: false,
    notes: '',
    source: 'import',
    ...overrides,
  };
}

function parseMoney(raw: string | undefined): number {
  if (!raw) return 0;
  const cleaned = raw.replace(/[$,\s]/g, '');
  const n = parseFloat(cleaned);
  return Number.isFinite(n) ? n : 0;
}

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function parseCompanyLabel(raw: string | undefined): GradingCompany | null {
  const s = (raw ?? '').trim();
  if (!s) return null;
  for (const c of GRADING_COMPANIES) {
    if (s.toLowerCase() === c.toLowerCase() || s.toLowerCase() === COMPANY_LABELS[c].toLowerCase()) {
      return c;
    }
  }
  return null;
}

function parseTierId(company: GradingCompany | null, raw: string | undefined): string | null {
  if (!company) return null;
  const s = (raw ?? '').trim().toLowerCase();
  if (!s) return null;
  const found = COMPANY_FEES[company].serviceLevels.find(
    (sl) => sl.id.toLowerCase() === s || sl.name.toLowerCase() === s,
  );
  return found ? found.id : null;
}

// ───── Collectr CSV Parser (also restores Grading Calculator extra columns) ─────

function parseCollectrCSV(content: string): GradingCard[] {
  const result = Papa.parse<Record<string, string>>(content.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (result.errors.length > 0 && result.data.length === 0) return [];

  const rawHeaders = Object.keys(result.data[0] || {});
  const marketPriceKey = rawHeaders.find((h) => h.toLowerCase().includes('market price')) || 'Market Price';

  return result.data.map((row) => {
    const company = parseCompanyLabel(row['Grading Company']);
    const serviceLevel = parseTierId(company, row['Service Level']);
    const g9 = parseMoney(row['Grade 9 Price']);
    const g10 = parseMoney(row['Grade 10 Price']);
    const gradeValues: Partial<Record<GradeNumber, number>> = {};
    if (g9 > 0) gradeValues[9] = g9;
    if (g10 > 0) gradeValues[10] = g10;
    const pcUrl = (row['PriceCharting URL'] || '').trim() || undefined;
    const pcTitle = (row['PriceCharting Match'] || '').trim() || undefined;

    const card = makeCard({
      cardName: row['Product Name'] || '',
      cardGame: detectCategory(row),
      set: row['Set'] || '',
      cardNumber: row['Card Number'] || '',
      language: (row['Language'] || '').trim() || 'EN',
      pricePaid: parseMoney(row['Average Cost Paid']),
      rawPrice: parseMoney(row[marketPriceKey]),
      quantity: Math.max(1, parseInt(row['Quantity'] || '1', 10) || 1),
      notes: row['Notes'] || '',
      gradeValues,
      company,
      serviceLevel,
      pokemonCenter: (row['Pokemon Center'] || '').trim().toLowerCase() === 'yes',
      ...(pcUrl ? { priceChartingUrl: pcUrl } : {}),
      ...(pcTitle ? { priceChartingTitle: pcTitle } : {}),
    });
    if (card.priceChartingUrl) {
      card.priceChartingLinkedKey = linkKey(card);
    }
    return card;
  });
}

// ───── Grading Submissions Report CSV Parser (round-trip) ─────

function parseSubmissionHeading(heading: string): { name: string; defaultCompany: GradingCompany | null } {
  const trimmed = heading.trim();
  for (const c of GRADING_COMPANIES) {
    const suffix = ` (${COMPANY_LABELS[c]})`;
    if (trimmed.endsWith(suffix)) {
      return { name: trimmed.slice(0, -suffix.length).trim() || trimmed, defaultCompany: c };
    }
  }
  return { name: trimmed || 'Imported Submission', defaultCompany: null };
}

function parseExpectedGrade(raw: string | undefined): { targetGrade?: GradeNumber; tenVariant: TenVariantKey | null } {
  const s = (raw ?? '').trim();
  if (!s) return { targetGrade: 10, tenVariant: null };
  const variant = TEN_VARIANTS.find((v) => v.label.toLowerCase() === s.toLowerCase());
  if (variant) return { targetGrade: 10, tenVariant: variant.key };
  const m = s.match(/(\d+(?:\.5)?)/);
  if (m) {
    const n = parseFloat(m[1]) as GradeNumber;
    if (ALL_GRADES.includes(n)) return { targetGrade: n, tenVariant: null };
  }
  return { targetGrade: 10, tenVariant: null };
}

function parseSubmissionsReportCSV(content: string): { submissions: Submission[]; cards: GradingCard[] } {
  const parsed = Papa.parse<string[]>(content.replace(/^\uFEFF/, ''), {
    header: false,
    skipEmptyLines: false,
  });

  const rows = parsed.data;
  const submissions: Submission[] = [];
  const cards: GradingCard[] = [];

  let i = 0;
  while (i < rows.length) {
    const row = rows[i];
    const c0 = (row[0] ?? '').trim();
    const c1 = (row[1] ?? '').trim();

    // Detect the itemized card table header row ("Card Name", "Set", ...)
    if (c0 === 'Card Name' && c1 === 'Set') {
      // Look at the immediately preceding non-empty row for the submission title
      let heading = `Imported Submission #${submissions.length + 1}`;
      for (let k = i - 1; k >= 0; k--) {
        const prev0 = (rows[k]?.[0] ?? '').trim();
        if (prev0) { heading = prev0; break; }
      }
      const { name, defaultCompany } = parseSubmissionHeading(heading);
      const sub: Submission = {
        id: crypto.randomUUID(),
        name,
        defaultCompany,
        includeInTotal: true,
      };
      submissions.push(sub);

      // Map column name -> index
      const colIdx = new Map<string, number>();
      row.forEach((h, idx) => colIdx.set(h.trim().toLowerCase(), idx));
      const cell = (r: string[], colName: string): string => {
        const idx = colIdx.get(colName.toLowerCase());
        return idx != null ? (r[idx] ?? '').trim() : '';
      };

      i++;
      while (i < rows.length) {
        const r = rows[i];
        const first = (r[0] ?? '').trim();
        if (!first || first.startsWith('SUBTOTAL')) {
          i++;
          break;
        }
        if (first.startsWith('(No counted cards')) {
          i++;
          continue;
        }

        const qty = Math.max(1, parseInt(cell(r, 'Qty'), 10) || 1);
        const pricePaid = round2(parseMoney(cell(r, 'Price Paid')) / qty);
        const rawPrice = round2(parseMoney(cell(r, 'Raw Value')) / qty);
        const expectedVal = round2(parseMoney(cell(r, 'Expected Value')) / qty);
        const subFeePerCard = round2(parseMoney(cell(r, 'Submission Fee')) / qty);
        const g9Val = parseMoney(cell(r, 'Grade 9 Value'));
        const g10Val = parseMoney(cell(r, 'Grade 10 Value'));

        const company = parseCompanyLabel(cell(r, 'Grader')) ?? defaultCompany;
        const tierLabel = cell(r, 'Service Tier');
        const matchedTierId = parseTierId(company, tierLabel);
        const lowerTierLabel = tierLabel.toLowerCase();
        // Preserve $0 custom fees explicitly labeled "Custom price", avoid baking
        // "Global custom price" into per-card overrides, and preserve preset fees.
        const customGradingFee = matchedTierId || lowerTierLabel === 'global custom price'
          ? null
          : lowerTierLabel === 'custom price'
            ? subFeePerCard
            : subFeePerCard > 0 ? subFeePerCard : null;

        const { targetGrade, tenVariant } = parseExpectedGrade(cell(r, 'Expected Grade'));
        const gradeValues: Partial<Record<GradeNumber, number>> = {};
        if (g9Val > 0) gradeValues[9] = g9Val;
        if (g10Val > 0) gradeValues[10] = g10Val;
        const tenVariants: Partial<Record<TenVariantKey, number>> = {};
        if (tenVariant && expectedVal > 0) {
          tenVariants[tenVariant] = expectedVal;
        } else if (targetGrade != null && expectedVal > 0 && !gradeValues[targetGrade]) {
          gradeValues[targetGrade] = expectedVal;
        }

        const pcUrl = cell(r, 'PriceCharting URL') || undefined;
        const card = makeCard({
          submissionId: sub.id,
          cardName: first,
          set: cell(r, 'Set'),
          cardNumber: cell(r, 'Card #'),
          cardGame: cell(r, 'Game') || 'Pokémon',
          language: cell(r, 'Lang') || 'EN',
          quantity: qty,
          pricePaid,
          rawPrice,
          gradeValues,
          ...(Object.keys(tenVariants).length > 0 ? { tenVariants } : {}),
          targetGrade,
          tenVariant,
          company,
          serviceLevel: matchedTierId,
          customGradingFee,
          notes: cell(r, 'Notes'),
          ...(pcUrl ? { priceChartingUrl: pcUrl } : {}),
        });
        if (card.priceChartingUrl) {
          card.priceChartingLinkedKey = linkKey(card);
        }
        cards.push(card);
        i++;
      }
      continue;
    }
    i++;
  }

  return { submissions, cards };
}

// ───── TCGPlayer CSV Parser ─────

function parseTCGPlayerCSV(content: string): GradingCard[] {
  const result = Papa.parse<Record<string, string>>(content.replace(/^\uFEFF/, ''), {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  if (result.errors.length > 0 && result.data.length === 0) return [];

  return result.data
    .filter((row) => row['TCGplayer Id'])
    .map((row) =>
      makeCard({
        cardName: row['Product Name'] || '',
        cardGame: detectCategory(row),
        set: row['Set Name'] || '',
        cardNumber: row['Number'] || '',
        rawPrice: parseFloat(row['TCG Market Price'] || '0') || 0,
        quantity: parseInt(row['Total Quantity'] || '1', 10) || 1,
      })
    );
}

// ───── TCGPlayer Text Parser ─────

const TEXT_LINE_RE =
  /^(\d+)\s+(.+?)\s+\[([A-Za-z0-9-]+)\]\s+(\S+)\s+\(([^)]+)\)\s+\$([0-9]+(?:\.[0-9]+)?)\s+each/;

function parseTCGPlayerText(content: string): GradingCard[] {
  const cards: GradingCard[] = [];

  for (const raw of content.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('TOTAL:') || line.startsWith('//')) continue;

    const m = TEXT_LINE_RE.exec(line);
    if (!m) continue;

    const [, qtyStr, name, setCode, cardNumber, , priceStr] = m;

    cards.push(
      makeCard({
        cardName: name.trim(),
        cardGame: 'Pokémon',
        set: resolveSetCode(setCode),
        cardNumber,
        rawPrice: parseFloat(priceStr) || 0,
        quantity: parseInt(qtyStr, 10) || 1,
      })
    );
  }

  return cards;
}

// ───── Unified entry point ─────

export interface ImportResult {
  cards: GradingCard[];
  submissions?: Submission[];
  error?: string;
  format?: string;
}

export function parseImport(content: string, filename: string): ImportResult {
  const format = detectFormat(content);

  if (format === 'tcgplayer-text-no-prices') {
    return {
      cards: [],
      error:
        'TCGPlayer text exports without prices are not supported. ' +
        'Enable "Show prices" in TCGPlayer when generating your text export, or use CSV export instead.',
    };
  }

  if (format === 'submissions-report') {
    const { submissions, cards } = parseSubmissionsReportCSV(content);
    if (submissions.length === 0) {
      return {
        cards: [],
        error: `Failed to parse "${filename}". No submissions were found in this report.`,
      };
    }
    return { cards, submissions, format };
  }

  let cards: GradingCard[];
  if (format === 'tcgplayer-csv') {
    cards = parseTCGPlayerCSV(content);
  } else if (format === 'tcgplayer-text-prices') {
    cards = parseTCGPlayerText(content);
  } else {
    cards = parseCollectrCSV(content);
  }

  if (cards.length === 0) {
    return {
      cards: [],
      error: `Failed to parse "${filename}". Make sure it's a valid Grading Calculator, TCGPlayer, or Collectr export.`,
    };
  }

  return { cards, format };
}
