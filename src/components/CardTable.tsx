import { useState, useEffect, useRef } from 'react';
import type { GradingCard, GradingCompany, GradeNumber, CardCalculation, AppSettings, CompanyFeeStructure, TenVariantKey } from '../types';
import { GRADING_COMPANIES, COMPANY_LABELS, CARD_GAMES, TEN_VARIANTS, PREMIUM_TENS, TEN_VARIANT_COMPANY, COMPANY_STANDARD_TEN } from '../types';
import { COMPANY_FEES } from '../gradingData';
import { compareCompanies, estimatePsaUpcharge, calculateCard, describeGradingFee, resolveTenVariant, effectiveGradeValue, getCardMaxValue, isTierBlockedForValue, getEligibleTier, getServiceLevels, hasAnyPrice } from '../gradingCalculator';
import { isPkcEligible } from '../pokemonCenterCards';
import NumberStepper from './NumberStepper';
import type { LookupStatus } from '../priceLookup';
import { isLinkCurrent } from '../priceLookup';
import { exportCSV, downloadCSV, EXPORT_SORT_OPTIONS } from '../csvExporter';
import type { ExportSortKey } from '../csvExporter';

interface Props {
  cards: GradingCard[];
  calculations: CardCalculation[];
  settings: AppSettings;
  lookupStatuses: Map<string, LookupStatus>;
  onUpdateCard: (id: string, updates: Partial<GradingCard>) => void;
  onUpdateSettings: (settings: AppSettings) => void;
  onDeleteCard: (id: string) => void;
  onAddCard: () => void;
  onSelectAll: () => void;
  onClearSelection: () => void;
  onLookupCard: (card: GradingCard) => void;
  onLookupAll: () => void;
  lookupInProgress: boolean;
  draftCard: GradingCard | null;
  onUpdateDraft: (updates: Partial<GradingCard>) => void;
  onConfirmDraft: () => void;
  onCancelDraft: () => void;
  onLookupDraft: () => void;
  draftLookupStatus?: LookupStatus;
}

function fmt(n: number): string {
  if (n === 0) return '—';
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
}

function fmtMult(n: number): string {
  if (n === 0) return '—';
  return `${n >= 0 ? '+' : ''}${n.toFixed(2)}x`;
}

function fmtMoney(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 });
}

/** Build an eBay sold-listings search URL for a card. */
function buildEbayUrl(card: GradingCard, company: GradingCompany | null): string {
  // Always include language for 151 set — EN and JP share the same set name
  const force151Language = /\b151\b/.test(card.set);
  const languagePart = (force151Language && card.language) ? card.language : null;

  // Include grading company + grade 10 (e.g. "PSA 10", "TAG 10", "BGS 10")
  const companyLabel = company === 'Beckett' ? 'BGS' : company;
  const gradePart = companyLabel ? `${companyLabel} 10` : null;

  const query = [
    card.cardGame,
    languagePart,
    card.set,
    card.cardName,
    card.cardNumber?.replace(/\/\d+$/, ''),
    gradePart,
  ]
    .filter(Boolean)
    .join(' ');

  return `https://www.ebay.com/sch/i.html?_nkw=${encodeURIComponent(query)}&LH_Complete=1&LH_Sold=1`;
}

// ───── Company Info Popover ─────

function CompanyInfoPopover({ fees }: { fees: CompanyFeeStructure }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  return (
    <div className="company-info-wrap" ref={ref}>
      <button
        className="company-info-btn"
        onClick={() => setOpen((v) => !v)}
        title={`View ${fees.company} fee structure`}
      >
        ⓘ
      </button>
      {open && (
        <div className="company-info-panel">
          <div className="company-info-panel__title">{fees.company} Fee Structure</div>

          {/* Service Levels */}
          <div className="company-info-section">Service Levels</div>
          <table className="company-info-table">
            <thead>
              <tr>
                <th>Tier</th>
                <th>Fee</th>
                <th>Turnaround</th>
                <th>Max Value</th>
                {fees.serviceLevels.some((sl) => sl.minCards) && <th>Min Cards</th>}
              </tr>
            </thead>
            <tbody>
              {fees.serviceLevels.map((sl) => (
                <tr key={sl.id}>
                  <td>{sl.name}</td>
                  <td>{fmtMoney(sl.baseFee)}</td>
                  <td>{sl.turnaround}</td>
                  <td>{sl.maxDeclaredValue ? fmtMoney(sl.maxDeclaredValue) : '—'}</td>
                  {fees.serviceLevels.some((s) => s.minCards) && <td>{sl.minCards ?? '—'}</td>}
                </tr>
              ))}
            </tbody>
          </table>

          {/* Value Upcharges */}
          <div className="company-info-section">Value Upcharges</div>
          <table className="company-info-table">
            <thead>
              <tr><th>Card Value</th><th>Extra Fee</th></tr>
            </thead>
            <tbody>
              {fees.valueUpcharges.map((u, i) => (
                <tr key={i}>
                  <td>
                    {fmtMoney(u.minValue)}
                    {u.maxValue !== null ? ` – ${fmtMoney(u.maxValue)}` : '+'}
                  </td>
                  <td>{u.fee === 0 ? 'None' : `+${fmtMoney(u.fee)}`}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Additional Services */}
          {fees.scoringOptions && fees.scoringOptions.length > 0 && (
            <>
              <div className="company-info-section">Additional Services</div>
              <table className="company-info-table">
                <tbody>
                  {fees.scoringOptions.map((opt) => (
                    <tr key={opt.name}>
                      <td>{opt.name}</td>
                      <td>+{fmtMoney(opt.additionalFee)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}

          {/* Shipping */}
          {fees.shippingEstimate !== undefined && (
            <div className="company-info-note">
              Est. return shipping: ~{fmtMoney(fees.shippingEstimate)}
            </div>
          )}

          {/* Pricing page link */}
          {fees.pricingUrl && (
            <a
              href={fees.pricingUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="company-info-link"
            >
              View official pricing page ↗
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export default function CardTable({
  cards, calculations, settings, lookupStatuses,
  onUpdateCard, onUpdateSettings, onDeleteCard, onAddCard, onSelectAll, onClearSelection, onLookupCard, onLookupAll, lookupInProgress,
  draftCard, onUpdateDraft, onConfirmDraft, onCancelDraft, onLookupDraft, draftLookupStatus,
}: Props) {
  const [search, setSearch] = useState('');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportSort, setExportSort] = useState<ExportSortKey>('g10-price');
  const [showGradePicker, setShowGradePicker] = useState(false);
  const gradePickerRef = useRef<HTMLDivElement>(null);

  // Close the grade picker on outside click
  useEffect(() => {
    if (!showGradePicker) return;
    const handler = (e: MouseEvent) => {
      if (gradePickerRef.current && !gradePickerRef.current.contains(e.target as Node)) {
        setShowGradePicker(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [showGradePicker]);

  // Toggle a grade's visibility (mirrors the Settings panel control)
  const toggleVisibleGrade = (g: GradeNumber) => {
    const cur = settings.visibleGrades;
    const next = cur.includes(g) ? cur.filter((x) => x !== g) : [...cur, g].sort((a, b) => a - b);
    if (next.length > 0) onUpdateSettings({ ...settings, visibleGrades: next });
  };

  const handleSort = (key: string) => {
    setSortKey((prev) => {
      if (prev !== key) { setSortDir('asc'); return key; }  // new column → asc
      if (sortDir === 'asc') { setSortDir('desc'); return key; }  // second click → desc
      setSortDir('asc'); return null;  // third click → cancel
    });
  };

  const SortIcon = ({ col }: { col: string }) => {
    if (sortKey !== col) return <span className="sort-icon sort-icon--none">⇅</span>;
    return <span className="sort-icon sort-icon--active">{sortDir === 'asc' ? '↑' : '↓'}</span>;
  };

  const toggleExpand = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const filteredCards = cards.filter((c) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      c.cardName.toLowerCase().includes(q) ||
      c.set.toLowerCase().includes(q) ||
      c.cardNumber.toLowerCase().includes(q) ||
      c.cardGame.toLowerCase().includes(q)
    );
  });

  const calcMap = new Map(calculations.map((c) => [c.cardId, c]));

  const getGradeResult = (cardId: string, grade: GradeNumber) => {
    const calc = calcMap.get(cardId);
    return calc?.grades.find((g) => g.grade === grade);
  };

  const sortedCards = sortKey
    ? [...filteredCards].sort((a, b) => {
        let av: number | string = 0;
        let bv: number | string = 0;
        const gradeNum = (key: string) => parseFloat(key.split('-')[1]) as GradeNumber;

        switch (true) {
          case sortKey === 'name':
            av = a.cardName.toLowerCase(); bv = b.cardName.toLowerCase(); break;
          case sortKey === 'game':
            av = a.cardGame.toLowerCase() || 'z';
            bv = b.cardGame.toLowerCase() || 'z';
            // Tie-break by card name
            if (av === bv) { av = a.cardName.toLowerCase(); bv = b.cardName.toLowerCase(); }
            break;
          case sortKey === 'set':
            av = a.set.toLowerCase(); bv = b.set.toLowerCase(); break;
          case sortKey === 'qty':
            av = a.quantity; bv = b.quantity; break;
          case sortKey === 'paid':
            av = a.pricePaid; bv = b.pricePaid; break;
          case sortKey === 'raw':
            av = a.rawPrice; bv = b.rawPrice; break;
          case sortKey.startsWith('price-'): {
            const g = gradeNum(sortKey);
            const ca = a.company ?? settings.defaultCompany ?? 'PSA';
            const cb = b.company ?? settings.defaultCompany ?? 'PSA';
            av = effectiveGradeValue(a, g, ca); bv = effectiveGradeValue(b, g, cb); break;
          }
          case sortKey.startsWith('profit-'): {
            const g = gradeNum(sortKey);
            const deductRaw = settings.deductRawFromProfit ?? true;
            const rawA = a.pricePaid || a.rawPrice || 0;
            const rawB = b.pricePaid || b.rawPrice || 0;
            av = (getGradeResult(a.id, g)?.profit ?? 0) + (deductRaw ? 0 : rawA);
            bv = (getGradeResult(b.id, g)?.profit ?? 0) + (deductRaw ? 0 : rawB); break;
          }
          case sortKey.startsWith('mult-'): {
            const g = gradeNum(sortKey);
            const deductRaw = settings.deductRawFromProfit ?? true;
            const rawA = a.pricePaid || a.rawPrice || 0;
            const rawB = b.pricePaid || b.rawPrice || 0;
            const pA = (getGradeResult(a.id, g)?.profit ?? 0) + (deductRaw ? 0 : rawA);
            const pB = (getGradeResult(b.id, g)?.profit ?? 0) + (deductRaw ? 0 : rawB);
            av = rawA > 0 ? pA / rawA : 0;
            bv = rawB > 0 ? pB / rawB : 0; break;
          }
        }

        const cmp = typeof av === 'string' && typeof bv === 'string'
          ? av.localeCompare(bv)
          : (av as number) - (bv as number);
        return sortDir === 'asc' ? cmp : -cmp;
      })
    : filteredCards;

  const updateGradeValue = (id: string, card: GradingCard, grade: GradeNumber, value: number) => {
    onUpdateCard(id, {
      gradeValues: { ...card.gradeValues, [grade]: value },
    });
  };

  const cardsWithNames = cards.filter((c) => c.cardName.trim());

  // Live calculation for the draft card so its profit/multiplier columns preview
  const draftCalc = draftCard ? calculateCard(draftCard, settings) : null;
  const draftGradeResults = draftCalc
    ? new Map(draftCalc.grades.map((g) => [g.grade, g]))
    : new Map();

  return (
    <div>
      <div className="table-controls">
        <button className="btn-add-card" onClick={onAddCard} disabled={!!draftCard} title={draftCard ? 'Finish the new card above first' : 'Add a new card'}>
          + Add Card
        </button>
        <input
          className="search-input"
          type="text"
          placeholder="Search cards..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <div className="grade-picker-wrap" ref={gradePickerRef}>
          <button
            className={`btn-grades${showGradePicker ? ' btn-grades--open' : ''}`}
            onClick={() => setShowGradePicker((v) => !v)}
            title="Show or hide grade columns"
          >
            Grades ▾
          </button>
          {showGradePicker && (
            <div className="grade-picker">
              <div className="grade-picker__title">Visible grades</div>
              <div className="grade-picker__chips">
                {([1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as GradeNumber[]).map((g) => (
                  <button
                    key={g}
                    className={`grade-chip${settings.visibleGrades.includes(g) ? ' grade-chip--on' : ''}`}
                    onClick={() => toggleVisibleGrade(g)}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
        {cards.length > 0 && (
          <>
            <button
              className="btn-select-all"
              onClick={onSelectAll}
              title="Count every card toward the totals"
            >
              Select All
            </button>
            <button
              className="btn-clear-selection"
              onClick={onClearSelection}
              title="Stop counting every card toward the totals"
            >
              Clear All
            </button>
          </>
        )}
        {cardsWithNames.length > 0 && (
          <button
            className="btn-lookup-all"
            onClick={onLookupAll}
            disabled={lookupInProgress}
            title="Fetch prices from PriceCharting for all cards"
          >
            {lookupInProgress ? (
              <>
                <span className="lookup-spinner" />
                Looking up...
              </>
            ) : (
              'Lookup All Prices'
            )}
          </button>
        )}
        {cards.length > 0 && (
          <button
            className="btn-export"
            onClick={() => setShowExportModal(true)}
            title="Export cards as CSV (Collectr-compatible)"
          >
            Export CSV
          </button>
        )}
      </div>

      {/* Export Modal */}
      {showExportModal && (() => {
        const skipUnpriced = settings.skipUnpricedCards === true;
        const countedCards = cards.filter(
          (c) => !c.noGrading && c.includeInTotal && !(skipUnpriced && !hasAnyPrice(c)),
        );
        const countedQty = countedCards.reduce((sum, c) => sum + c.quantity, 0);
        return (
          <div className="modal-overlay" onClick={() => setShowExportModal(false)}>
            <div className="modal-content" onClick={(e) => e.stopPropagation()}>
              <div className="modal-title">Export CSV</div>
              <p className="modal-desc">
                Exports {countedQty} counted card{countedQty === 1 ? '' : 's'} (checked and included in calculations) as a Collectr-compatible CSV with your grading data appended as extra columns.
              </p>
              <label className="modal-label">Sort by:</label>
              <select
                className="modal-select"
                value={exportSort}
                onChange={(e) => setExportSort(e.target.value as ExportSortKey)}
              >
                {EXPORT_SORT_OPTIONS.map((opt) => (
                  <option key={opt.key} value={opt.key}>{opt.label}</option>
                ))}
              </select>
              <div className="modal-actions">
                <button
                  className="modal-btn modal-btn--primary"
                  disabled={countedCards.length === 0}
                  onClick={() => {
                    const csv = exportCSV(countedCards, calculations, settings, exportSort);
                    downloadCSV(csv, `grading-export-${new Date().toISOString().slice(0, 10)}.csv`);
                    setShowExportModal(false);
                  }}
                >
                  Download
                </button>
                <button
                  className="modal-btn"
                  onClick={() => setShowExportModal(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      <div className="table-wrapper">
        <table className="card-table">
          <thead>
            <tr>
              <th className="th-center" style={{ width: 34 }} title="Count toward totals">✓</th>
              <th style={{ width: 30 }}></th>
              <th className="th-sortable" onClick={() => handleSort('name')}>
                Card Name <SortIcon col="name" />
              </th>
              <th className="th-sortable" onClick={() => handleSort('game')}>
                Game <SortIcon col="game" />
              </th>
              <th className="th-sortable" onClick={() => handleSort('set')}>
                Set <SortIcon col="set" />
              </th>
              <th>#</th>
              <th className="th-center th-sortable" onClick={() => handleSort('qty')}>
                Qty <SortIcon col="qty" />
              </th>
              <th className="th-right th-sortable" onClick={() => handleSort('paid')}>
                Paid <SortIcon col="paid" />
              </th>
              <th className="th-right th-sortable" onClick={() => handleSort('raw')}>
                Raw <SortIcon col="raw" />
              </th>
              {settings.visibleGrades.map((g) => (
                <th key={`price-${g}`} className="th-center grade-col th-sortable" onClick={() => handleSort(`price-${g}`)}>
                  <span className="grade-header">
                    Grade {g}
                    <span className="grade-header__sub">Price</span>
                  </span>
                  <SortIcon col={`price-${g}`} />
                </th>
              ))}
              {settings.visibleGrades.map((g) => (
                <th key={`profit-${g}`} className="th-center grade-col th-sortable" onClick={() => handleSort(`profit-${g}`)}>
                  <span className="grade-header">
                    G{g} Profit
                    <span className="grade-header__sub">After Fees</span>
                  </span>
                  <SortIcon col={`profit-${g}`} />
                </th>
              ))}
              {settings.visibleGrades.map((g) => (
                <th key={`mult-${g}`} className="th-center grade-col th-sortable" onClick={() => handleSort(`mult-${g}`)}>
                  <span className="grade-header">
                    G{g} Multi
                    <span className="grade-header__sub">ROI</span>
                  </span>
                  <SortIcon col={`mult-${g}`} />
                </th>
              ))}
              <th className="th-center">Company</th>
              <th className="th-center">Upcharge</th>
            </tr>
          </thead>
          <tbody>
            {draftCard && (
              <>
                <tr className="draft-banner-row">
                  <td colSpan={100}>
                    New card - type a name (or paste a PriceCharting link), search prices with 🔍, then press ✓ to add it (✕ discards).
                  </td>
                </tr>
                <CardRow
                  isDraft
                  card={draftCard}
                  gradeResults={draftGradeResults}
                  settings={settings}
                  expanded={false}
                  lookupStatus={draftLookupStatus}
                  profitTier={null}
                  onToggleExpand={() => {}}
                  onUpdate={onUpdateDraft}
                  onUpdateGrade={(grade, value) => onUpdateDraft({ gradeValues: { ...draftCard.gradeValues, [grade]: value } })}
                  onDelete={onCancelDraft}
                  onLookup={onLookupDraft}
                  onConfirm={onConfirmDraft}
                />
              </>
            )}
            {!draftCard && filteredCards.length === 0 && (
              <tr>
                <td className="empty-row" colSpan={100}>
                  No cards yet. Import a CSV or add cards manually.
                </td>
              </tr>
            )}
            {sortedCards.map((card) => {
              const calc = calcMap.get(card.id);
              const gradeResults = calc ? new Map(calc.grades.map((g) => [g.grade, g])) : new Map();
              const lookupStatus = lookupStatuses.get(card.id);

              // Determine profit highlight tier based on configured grade (default G10)
              const thresholds = settings.profitThresholds ?? { green: 50, yellow: 25, highlightGrade: 10 };
              const highlightGrade = thresholds.highlightGrade ?? 10;
              const highlightProfit = card.noGrading ? null : (gradeResults.get(highlightGrade)?.profit ?? null);
              const profitTier = (highlightProfit === null)
                ? null
                : highlightProfit >= thresholds.green ? 'green'
                : highlightProfit >= thresholds.yellow ? 'yellow'
                : 'red';

              return (
                <CardRow
                  key={card.id}
                  card={card}
                  gradeResults={gradeResults}
                  settings={settings}
                  expanded={expandedRows.has(card.id)}
                  lookupStatus={lookupStatus}
                  profitTier={profitTier}
                  onToggleExpand={() => toggleExpand(card.id)}
                  onUpdate={(updates) => onUpdateCard(card.id, updates)}
                  onUpdateGrade={(grade, value) => updateGradeValue(card.id, card, grade, value)}
                  onDelete={() => onDeleteCard(card.id)}
                  onLookup={() => onLookupCard(card)}
                />
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="table-footer">
        {sortedCards.length} card{sortedCards.length !== 1 ? 's' : ''}
        {search && ` matching "${search}"`}
        {sortKey && <span className="sort-active-label"> · sorted by {sortKey.replace('-', ' g')} {sortDir}</span>}
      </div>
    </div>
  );
}

// ───── Individual Card Row ─────

interface CardRowProps {
  card: GradingCard;
  gradeResults: Map<GradeNumber, { grade: GradeNumber; expectedPrice: number; gradingFee: number; upcharge: number; totalCost: number; profit: number; multiplier: number }>;
  settings: AppSettings;
  expanded: boolean;
  lookupStatus?: LookupStatus;
  profitTier: 'green' | 'yellow' | 'red' | null;
  onToggleExpand: () => void;
  onUpdate: (updates: Partial<GradingCard>) => void;
  onUpdateGrade: (grade: GradeNumber, value: number) => void;
  onDelete: () => void;
  onLookup: () => void;
  isDraft?: boolean;
  onConfirm?: () => void;
}

function CardRow({ card, gradeResults, settings, expanded, lookupStatus, profitTier, onToggleExpand, onUpdate, onUpdateGrade, onDelete, onLookup, isDraft, onConfirm }: CardRowProps) {
  const effectiveCompany = card.noGrading ? null : (card.company ?? settings.defaultCompany);
  const feeInfo = describeGradingFee(card, settings);
  // Presets for this card's grader (company-less presets apply to any grader).
  const presets = (settings.feePresets ?? []).filter((p) => !p.company || !effectiveCompany || p.company === effectiveCompany);

  // Expected grade — columns for grades above it are greyed out (they're moot
  // once you expect a lower grade). Default: the top visible grade.
  const topVisible = settings.visibleGrades[settings.visibleGrades.length - 1] ?? 10;
  const targetGrade = card.targetGrade ?? topVisible;
  const aboveTarget = (g: GradeNumber) => g > targetGrade;

  const tierClass = `${isDraft ? 'card-row--draft ' : ''}${profitTier ? `row-profit-${profitTier}` : ''}${card.includeInTotal ? '' : ' row-excluded'}`.trim();

  return (
    <>
      <tr className={tierClass} style={isDraft ? undefined : !card.includeInTotal ? { opacity: 0.45 } : card.noGrading ? { opacity: 0.5 } : undefined}>
        {/* Include in totals */}
        <td className="td-center">
          {!isDraft && (
            <input
              type="checkbox"
              className="include-check"
              checked={card.includeInTotal}
              onChange={(e) => onUpdate({ includeInTotal: e.target.checked })}
              title={card.includeInTotal ? 'Counted toward totals (click to exclude)' : 'Not counted toward totals (click to include)'}
            />
          )}
        </td>

        {/* Expand */}
        <td>
          {!card.noGrading && !isDraft && (
            <button className="expand-btn" onClick={onToggleExpand} title="Compare companies">
              {expanded ? '▼' : '▶'}
            </button>
          )}
        </td>

        {/* Card Name */}
        <td>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            {isDraft ? (
              <button
                className="row-action-btn row-action-btn--confirm"
                onClick={onConfirm}
                disabled={!card.cardName.trim()}
                title="Add this card to the table"
              >
                ✓
              </button>
            ) : null}
            <button
              className="row-action-btn row-action-btn--delete"
              onClick={onDelete}
              title={isDraft ? 'Discard this card' : 'Delete card'}
            >
              ✕
            </button>
            <input
              className="cell-input cell-input--name"
              // Focus the name field the instant the draft row mounts, so
              // clicking "+ New Card" lets the user start typing immediately
              // without a second click into the box. autoFocus only fires on
              // mount, which happens exactly when a fresh draft row appears.
              autoFocus={isDraft}
              value={card.cardName}
              onChange={(e) => onUpdate({ cardName: e.target.value })}
              placeholder="Card name or PriceCharting link"
            />
            {card.cardGame === 'Pokémon' && (isPkcEligible(card) || card.pokemonCenter) && (
              // Show the PKC button ONLY for cards that actually have a Pokémon
              // Center stamped variant (in the known list), or one already
              // marked/detected as stamped. Other Pokémon cards get no button.
              <button
                className={`pc-stamp-btn${card.pokemonCenter ? ' pc-stamp-btn--active' : ''}`}
                onClick={() => onUpdate({ pokemonCenter: !card.pokemonCenter })}
                title={card.pokemonCenter ? 'Pokémon Center stamp (click to remove)' : 'Mark as Pokémon Center stamped variant'}
              >
                PKC
              </button>
            )}
            {/* Lookup price button — always visible next to card name */}
            <button
              className="row-action-btn lookup-btn-inline"
              onClick={onLookup}
              disabled={!card.cardName.trim() || lookupStatus?.status === 'loading'}
              title={isLinkCurrent(card)
                ? 'Refresh prices from the linked PriceCharting page'
                : card.priceChartingUrl
                  ? 'Card details changed since it was linked — search PriceCharting again'
                  : 'Lookup prices on PriceCharting (or paste a PriceCharting link as the name)'}
            >
              {lookupStatus?.status === 'loading' ? (
                <span className="lookup-spinner" />
              ) : '🔍'}
            </button>
            {/* Show PriceCharting link — from live lookup or persisted card data */}
            {(() => {
              const url = lookupStatus?.status === 'done' ? lookupStatus.result?.url : card.priceChartingUrl;
              const title = lookupStatus?.status === 'done' ? lookupStatus.result?.matchedTitle : card.priceChartingTitle;
              if (!url) return null;
              const stale = !isLinkCurrent(card);
              return (
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`lookup-link${stale ? ' lookup-link--stale' : ''}`}
                  title={stale
                    ? `Was: ${title || 'PriceCharting page'} - details changed, 🔍 will search again`
                    : `Linked: ${title || 'View on PriceCharting'} - 🔍 refreshes prices from this page`}
                >
                  PC
                </a>
              );
            })()}
            {card.priceChartingUrl && !isDraft && (
              <button
                type="button"
                className="row-action-btn lookup-unlink"
                onClick={(e) => { e.stopPropagation(); onUpdate({ priceChartingUrl: undefined, priceChartingTitle: undefined }); }}
                title="Unlink from this PriceCharting page (🔍 will search by name again)"
                style={{ fontSize: 10, opacity: 0.6, padding: '0 3px' }}
              >
                ✕
              </button>
            )}
          </div>
          {/* Matched title — from live lookup or persisted card data */}
          {(() => {
            const matchedTitle = lookupStatus?.status === 'done'
              ? lookupStatus.result?.matchedTitle
              : (!lookupStatus || lookupStatus.status === 'pending') ? card.priceChartingTitle : undefined;
            if (!matchedTitle) return null;
            return (
              <div className="lookup-matched" title={matchedTitle}>
                Matched: {matchedTitle}
              </div>
            );
          })()}
          {/* Confirmation that the search filled in Set / Card # from the match */}
          {lookupStatus?.status === 'done' && lookupStatus.filled
            && (lookupStatus.filled.set || lookupStatus.filled.number) && (
            <div className="lookup-filled">
              ✓ Found.
              {lookupStatus.filled.set ? ` ${lookupStatus.filled.set}` : ''}
              {lookupStatus.filled.number ? ` #${lookupStatus.filled.number}` : ''}
              {' - '}Filled in {[
                lookupStatus.filled.set ? 'Set' : null,
                lookupStatus.filled.number ? 'Card #' : null,
              ].filter(Boolean).join(' & ')}
            </div>
          )}
          {lookupStatus?.status === 'error' && (
            <div className="lookup-error">{lookupStatus.error}</div>
          )}
          {lookupStatus?.status === 'not-found' && (
            <div className="lookup-error">No prices found</div>
          )}
        </td>

        {/* Game */}
        <td>
          <select
            className="cell-select"
            value={CARD_GAMES.includes(card.cardGame as typeof CARD_GAMES[number]) ? card.cardGame : '__custom'}
            onChange={(e) => {
              if (e.target.value === '__custom') {
                const custom = prompt('Enter card game name:');
                if (custom) onUpdate({ cardGame: custom });
              } else {
                onUpdate({ cardGame: e.target.value });
              }
            }}
          >
            {CARD_GAMES.map((g) => (
              <option key={g} value={g}>{g}</option>
            ))}
            {!CARD_GAMES.includes(card.cardGame as typeof CARD_GAMES[number]) && (
              <option value={card.cardGame}>{card.cardGame}</option>
            )}
            <option value="__custom">Custom...</option>
          </select>
        </td>

        {/* Set */}
        <td>
          <input
            className="cell-input cell-input--set"
            value={card.set}
            onChange={(e) => onUpdate({ set: e.target.value })}
            placeholder="Set"
          />
        </td>

        {/* Card # */}
        <td>
          <input
            className="cell-input cell-input--narrow"
            value={card.cardNumber}
            onChange={(e) => onUpdate({ cardNumber: e.target.value })}
            placeholder="#"
          />
        </td>

        {/* Quantity */}
        <td className="td-center">
          {(() => {
            const qty = card.quantity || 1;
            return (
              <div className="qty-stepper">
                <input
                  className="cell-input cell-input--qty"
                  type="number"
                  step="1"
                  min="1"
                  value={qty}
                  onChange={(e) => onUpdate({ quantity: Math.max(1, parseInt(e.target.value, 10) || 1) })}
                  title="Quantity of this card"
                />
                <div className="qty-stepper__btns">
                  <button
                    type="button"
                    className="qty-btn"
                    onClick={() => onUpdate({ quantity: qty + 1 })}
                    title="Increase quantity"
                    aria-label="Increase quantity"
                  >
                    ▲
                  </button>
                  {/* No down arrow at 1 — remove a card with the delete button instead */}
                  <button
                    type="button"
                    className={`qty-btn${qty <= 1 ? ' qty-btn--hidden' : ''}`}
                    onClick={() => onUpdate({ quantity: Math.max(1, qty - 1) })}
                    title="Decrease quantity"
                    aria-label="Decrease quantity"
                    tabIndex={qty <= 1 ? -1 : 0}
                  >
                    ▼
                  </button>
                </div>
              </div>
            );
          })()}
        </td>

        {/* Price Paid */}
        <td className="td-right">
          <NumberStepper
            value={card.pricePaid}
            onChange={(v) => onUpdate({ pricePaid: v })}
          />
        </td>

        {/* Raw Price */}
        <td className="td-right">
          <NumberStepper
            value={card.rawPrice}
            onChange={(v) => onUpdate({ rawPrice: v })}
          />
        </td>

        {/* Grade Price columns. Grade 10 shows the price the card is actually
            valued at under its grader (BGS 10 for Beckett, TAG 10 for TAG, a
            picked premium), and edits that same price. */}
        {settings.visibleGrades.map((g) => {
          const tenKey = g === 10 && effectiveCompany ? resolveTenVariant(card, effectiveCompany) : null;
          const tenLabel = tenKey ? TEN_VARIANTS.find((v) => v.key === tenKey)?.label : null;
          return (
            <td key={`price-${g}`} className={`td-center${aboveTarget(g) ? ' col-above-target' : ''}`}>
              <NumberStepper
                value={tenKey ? effectiveGradeValue(card, 10, effectiveCompany ?? undefined) : (card.gradeValues[g] ?? 0)}
                onChange={(v) => tenKey
                  ? onUpdate({ tenVariants: { ...card.tenVariants, [tenKey]: v } })
                  : onUpdateGrade(g, v)}
                title={tenKey ? `${tenLabel} price (what this card is valued at under ${effectiveCompany})` : undefined}
              />
              {tenLabel && <div className="grade-price-src">{tenLabel}</div>}
            </td>
          );
        })}

        {/* Profit columns */}
        {settings.visibleGrades.map((g) => {
          if (card.noGrading) return <td key={`profit-${g}`} className="td-center profit-zero">—</td>;
          const result = gradeResults.get(g);
          const deductRaw = settings.deductRawFromProfit ?? true;
          const rawCost = card.pricePaid || card.rawPrice || 0;
          const profit = result ? result.profit + (deductRaw ? 0 : rawCost) : 0;
          const cls = profit > 0 ? 'profit-positive' : profit < 0 ? 'profit-negative' : 'profit-zero';
          return (
            <td key={`profit-${g}`} className={`td-center ${cls}${aboveTarget(g) ? ' col-above-target' : ''}`}>
              {fmt(profit)}
            </td>
          );
        })}

        {/* Multiplier columns */}
        {settings.visibleGrades.map((g) => {
          if (card.noGrading) return <td key={`mult-${g}`} className="td-center"><span className="multiplier multiplier--neutral">—</span></td>;
          const result = gradeResults.get(g);
          const deductRaw = settings.deductRawFromProfit ?? true;
          const rawCost = card.pricePaid || card.rawPrice || 0;
          const profit = result ? result.profit + (deductRaw ? 0 : rawCost) : 0;
          const mult = result && rawCost > 0 ? profit / rawCost : 0;
          const cls = mult > 20 ? 'multiplier--cosmos'
            : mult > 10 ? 'multiplier--gold'
            : mult > 5 ? 'multiplier--silver'
            : mult > 0 ? 'multiplier--positive'
            : mult < 0 ? 'multiplier--negative'
            : 'multiplier--neutral';
          return (
            <td key={`mult-${g}`} className={`td-center${aboveTarget(g) ? ' col-above-target' : ''}`}>
              <span className={`multiplier ${cls}`}>{fmtMult(mult)}</span>
            </td>
          );
        })}

        {/* Company per-card */}
        <td className="td-center">
          <div style={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'center' }}>
            <select
              className="company-cell-select"
              value={card.noGrading ? '__none' : (card.company ?? '')}
              onChange={(e) => {
                if (e.target.value === '__none') {
                  onUpdate({ noGrading: true, company: null, serviceLevel: null });
                } else {
                  // Changing the company resets the tier to that company's default
                  // so the service level and calculation use the new company.
                  onUpdate({ noGrading: false, company: (e.target.value || null) as GradingCompany | null, serviceLevel: null });
                }
              }}
            >
              <option value="">Default{settings.defaultCompany ? ` (${settings.defaultCompany})` : ''}</option>
              {GRADING_COMPANIES.map((c) => (
                <option key={c} value={c}>{COMPANY_LABELS[c]}</option>
              ))}
              <option value="__none">No Grading</option>
            </select>
            {effectiveCompany && !card.noGrading && (
              <CompanyInfoPopover fees={COMPANY_FEES[effectiveCompany]} />
            )}
          </div>
          {effectiveCompany && !card.noGrading && (() => {
            const levels = getServiceLevels(effectiveCompany, settings);
            const cardMaxVal = getCardMaxValue(card, effectiveCompany, settings);
            const defaultTierId = settings.defaultServiceLevel[effectiveCompany];
            const defaultTier = levels.find((l) => l.id === defaultTierId) ?? levels[0];
            const defaultBlocked = isTierBlockedForValue(defaultTier, cardMaxVal, levels);
            const requestedTierId = card.serviceLevel ?? defaultTierId;
            const eligibleTier = getEligibleTier(effectiveCompany, requestedTierId, cardMaxVal, settings);
            const wasAutoBumped = eligibleTier.id !== requestedTierId;
            const selectValue = feeInfo.source === 'preset'
              ? `preset:${card.feePresetId}`
              : card.customGradingFee != null
                ? '__custom'
                : wasAutoBumped
                  ? eligibleTier.id
                  : (card.serviceLevel ?? '');
            return (
            <div style={{ display: 'flex', alignItems: 'center', gap: 3, justifyContent: 'center', marginTop: 2 }}>
              <select
                className="company-cell-select"
                value={selectValue}
                title={wasAutoBumped
                  ? `Grading price: ${feeInfo.label} (auto-selected because card value ${fmtMoney(cardMaxVal)} exceeds lower tier limits)`
                  : `Grading price: ${feeInfo.label}`}
                onChange={(e) => {
                  const v = e.target.value;
                  if (v === '__custom') {
                    onUpdate({ customGradingFee: feeInfo.fee, feePresetId: null });
                  } else if (v.startsWith('preset:')) {
                    const preset = presets.find((p) => p.id === v.slice(7));
                    if (preset) {
                      onUpdate({
                        feePresetId: preset.id,
                        customGradingFee: preset.price,
                        ...(preset.company ? { company: preset.company, serviceLevel: null } : {}),
                      });
                    }
                  } else {
                    const pickedTier = v ? levels.find((l) => l.id === v) : defaultTier;
                    if (pickedTier && isTierBlockedForValue(pickedTier, cardMaxVal, levels)) return;
                    onUpdate({ serviceLevel: v || null, customGradingFee: null, feePresetId: null });
                  }
                }}
              >
                <option value="" disabled={defaultBlocked}>
                  {defaultBlocked
                    ? `Default — ${defaultTier.name} (max ${fmtMoney(defaultTier.maxDeclaredValue!)})`
                    : 'Default'}
                </option>
                {levels.map((sl) => {
                  const blocked = isTierBlockedForValue(sl, cardMaxVal, levels);
                  return (
                    <option key={sl.id} value={sl.id} disabled={blocked}>
                      {sl.name}{blocked ? ` (max ${fmtMoney(sl.maxDeclaredValue!)})` : ''}
                    </option>
                  );
                })}
                <option value="__custom">Custom $…</option>
                {presets.length > 0 && (
                  <optgroup label="Presets">
                    {presets.map((p) => (
                      <option key={p.id} value={`preset:${p.id}`}>{p.name} (${p.price})</option>
                    ))}
                  </optgroup>
                )}
              </select>
              {/* Per-card grading price — always editable. Typing a value sets
                  this card's own custom price (and detaches it from a preset);
                  ✕ returns the card to its tier price. */}
              <NumberStepper
                value={feeInfo.fee}
                blankWhenZero={false}
                onChange={(v) => onUpdate({ customGradingFee: v, feePresetId: null })}
                inputClassName={`cell-input cell-input--custom-fee${feeInfo.source === 'tier' || feeInfo.source === 'global' ? ' cell-input--fee-derived' : ''}`}
                title={feeInfo.source === 'card' ? 'Custom grading price for this card' : `Grading price (${feeInfo.label}) — type to set a custom price for this card`}
              />
              {(card.customGradingFee != null || card.feePresetId) && (
                <button
                  type="button"
                  className="row-action-btn row-action-btn--clear-fee"
                  onClick={() => onUpdate({ customGradingFee: null, feePresetId: null })}
                  title="Clear custom price (use tier price)"
                >
                  ✕
                </button>
              )}
              {card.cardName.trim() && (
                <a
                  href={buildEbayUrl(card, effectiveCompany)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="link-btn link-btn--ebay"
                  onClick={(e) => e.stopPropagation()}
                  style={{ margin: 0, flexShrink: 0 }}
                >
                  eBay
                </a>
              )}
            </div>
            );
          })()}
          {/* Premium "10" grade selector — only the variant(s) for this card's
              grader, and only when the card has such prices. */}
          {!card.noGrading && (() => {
            const auto = effectiveCompany ? COMPANY_STANDARD_TEN[effectiveCompany] : undefined;
            const autoPrice = auto ? (card.tenVariants?.[auto] ?? 0) : 0;
            const autoLabel = auto ? TEN_VARIANTS.find((v) => v.key === auto)?.label : undefined;
            const variants = TEN_VARIANTS.filter(
              (v) => v.key !== auto && (card.tenVariants?.[v.key] ?? 0) > 0 && TEN_VARIANT_COMPANY[v.key] === effectiveCompany,
            );
            if (variants.length === 0 && autoPrice <= 0) return null;
            const stdPrice = card.gradeValues[10] ?? 0;
            // When the grader has its own 10 that is the default; PSA 10 becomes an explicit pick.
            const value = card.tenVariant === 'psa10' ? 'psa10' : (card.tenVariant && card.tenVariant !== auto ? card.tenVariant : '');
            return (
              <div style={{ display: 'flex', justifyContent: 'center', marginTop: 3 }}>
                <select
                  className={`company-cell-select ten-variant-select${value ? ' ten-variant-select--active' : ''}`}
                  value={value}
                  onChange={(e) => onUpdate({ tenVariant: (e.target.value || null) as TenVariantKey | null })}
                  title={`Which '10' grade to value this card at (default: ${autoPrice > 0 ? autoLabel : 'PSA 10'})`}
                >
                  {autoPrice > 0 ? (
                    <>
                      <option value="">10 ▸ {autoLabel} ({fmtMoney(autoPrice)})</option>
                      <option value="psa10">10 ▸ PSA 10{stdPrice > 0 ? ` (${fmtMoney(stdPrice)})` : ''}</option>
                    </>
                  ) : (
                    <option value="">10 ▸ PSA{stdPrice > 0 ? ` (${fmtMoney(stdPrice)})` : ''}</option>
                  )}
                  {variants.map((v) => (
                    <option key={v.key} value={v.key}>
                      10 ▸ {v.label} ({fmtMoney(card.tenVariants![v.key]!)})
                    </option>
                  ))}
                </select>
              </div>
            );
          })()}
        </td>

        {/* Tier / upcharge guidance — what it costs if the card needs a higher tier */}
        <td className="td-center">
          {(() => {
            const est = estimatePsaUpcharge(card, settings);
            if (!est || (est.upcharge <= 0 && est.avoidedUpcharge <= 0 && est.overpay <= 0 && !est.recommend)) {
              return <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>;
            }
            return (
              <div className="psa-upcharge">
                {est.upcharge > 0 && (
                  <span
                    className="psa-upcharge__fee"
                    title={`At its top grade (~${fmt(est.topGradeValue)}) this card exceeds the ${est.selectedTierName} value cap, so PSA re-bills it to ${est.requiredTierName} — about ${fmt(est.upcharge)} extra.`}
                  >
                    +{fmt(est.upcharge)} upcharge
                  </span>
                )}
                {est.recommend && (
                  <span
                    className="psa-upcharge__rec"
                    title={`Projected top-grade value (~${fmt(est.topGradeValue)}) will be upcharged into ${est.recommendedTierName} territory anyway. Submitting at ${est.recommendedTierName} costs about the same but is much faster.`}
                  >
                    ▲ Consider {est.recommendedTierName}
                  </span>
                )}
                {est.avoidedUpcharge > 0 && (
                  <span
                    className="psa-upcharge__avoided"
                    title={`${est.selectedTierName} already covers this card's top-grade value (~${fmt(est.topGradeValue)}), so you avoid the ~${fmt(est.avoidedUpcharge)} upcharge a Value submission would trigger. Same total cost, faster turnaround, and no surprise bill — that's the value of this tier.`}
                  >
                    ✓ avoids {fmt(est.avoidedUpcharge)} upcharge
                  </span>
                )}
                {est.overpay > 0 && (
                  <span
                    className="psa-upcharge__over"
                    title={`This card's top-grade value (~${fmt(est.topGradeValue)}) only needs ${est.requiredTierName}. ${est.selectedTierName} is about ${fmt(est.overpay)} more than necessary.`}
                  >
                    {est.requiredTierName} covers it (−{fmt(est.overpay)})
                  </span>
                )}
              </div>
            );
          })()}
        </td>

      </tr>

      {/* Inline comparison */}
      {expanded && !card.noGrading && (
        <InlineComparison card={card} settings={settings} onUpdate={onUpdate} />
      )}
    </>
  );
}

// ───── Inline Company Comparison ─────

function InlineComparison({ card, settings, onUpdate }: { card: GradingCard; settings: AppSettings; onUpdate: (updates: Partial<GradingCard>) => void }) {
  const topVisible = settings.visibleGrades[settings.visibleGrades.length - 1] ?? 10;
  const selectedGrade: GradeNumber = card.targetGrade ?? topVisible;
  const setSelectedGrade = (g: GradeNumber) => onUpdate({ targetGrade: g });

  const comparisons = compareCompanies(card, selectedGrade, settings);
  const bestProfit = Math.max(...comparisons.map((c) => c.totalProfit));
  const selectedCompany = card.company ?? settings.defaultCompany;

  const colSpan = 11 + settings.visibleGrades.length * 3;
  const lowSelected = selectedGrade <= 8;

  // Premium "10+" for this card's grader (Beckett → Black Label, TAG/CGC →
  // Pristine). Shown as a button left of the 10 button; PSA/ARS/PSG have none.
  const premium = PREMIUM_TENS.find((p) => p.company === selectedCompany);
  const premiumActive = selectedGrade === 10 && !!premium && card.tenVariant === premium.key;
  const plainTenActive = selectedGrade === 10 && !premiumActive;
  // Whether the bottom price box is editing a premium price vs a plain grade.
  const editingPremiumPrice = premiumActive && premium != null;

  return (
    <tr className="inline-comparison">
      <td colSpan={colSpan}>
        <div className="inline-comparison__inner">
          {/* Expected grade — drives the table totals and greys higher columns */}
          <div className="comparison-grade-tabs" style={{ marginBottom: 4 }}>
            <span className="comparison-grade-label">Expected grade:</span>
            {/* Premium "10+" for this card's grader, sitting left of the 10 button */}
            {premium && (
              <button
                className={`comparison-grade-tab comparison-grade-tab--premium ${premiumActive ? 'comparison-grade-tab--active' : ''}`}
                onClick={() => onUpdate({ targetGrade: 10, tenVariant: premium.key })}
                title={`Value this card at ${premium.label}`}
              >
                {premium.short}
              </button>
            )}
            <button
              className={`comparison-grade-tab ${plainTenActive ? 'comparison-grade-tab--active' : ''}`}
              onClick={() => onUpdate({ targetGrade: 10, tenVariant: null })}
            >
              10
            </button>
            <button
              className={`comparison-grade-tab ${selectedGrade === 9 ? 'comparison-grade-tab--active' : ''}`}
              onClick={() => onUpdate({ targetGrade: 9, tenVariant: null })}
            >
              9
            </button>
            <select
              className={`comparison-grade-select${lowSelected ? ' comparison-grade-select--active' : ''}`}
              value={lowSelected ? String(selectedGrade) : ''}
              onChange={(e) => { if (e.target.value) onUpdate({ targetGrade: parseInt(e.target.value, 10) as GradeNumber, tenVariant: null }); }}
              title="Pick grade 8 or lower"
            >
              <option value="">8 or lower</option>
              {[8, 7, 6, 5, 4, 3, 2, 1].map((g) => (
                <option key={g} value={g}>Grade {g}</option>
              ))}
            </select>
            {/* Expected price at the selected grade — editable here even when that
                grade isn't a visible column in the table. For a premium pick it
                edits that premium's price. */}
            {editingPremiumPrice ? (
              <>
                <span className="comparison-grade-label" style={{ marginLeft: 8 }}>{premium!.label} price $</span>
                <NumberStepper
                  value={card.tenVariants?.[premium!.key] ?? 0}
                  onChange={(v) => onUpdate({ tenVariants: { ...card.tenVariants, [premium!.key]: v } })}
                  title={`Expected sale price at ${premium!.label}`}
                />
              </>
            ) : (
              <>
                {(() => {
                  const tenKey = selectedGrade === 10 && selectedCompany ? resolveTenVariant(card, selectedCompany) : null;
                  const label = tenKey ? TEN_VARIANTS.find((v) => v.key === tenKey)?.label : `Grade ${selectedGrade}`;
                  return (
                    <>
                      <span className="comparison-grade-label" style={{ marginLeft: 8 }}>{label} price $</span>
                      <NumberStepper
                        value={tenKey ? (card.tenVariants?.[tenKey] ?? 0) : (card.gradeValues[selectedGrade] ?? 0)}
                        onChange={(v) => tenKey
                          ? onUpdate({ tenVariants: { ...card.tenVariants, [tenKey]: v } })
                          : onUpdate({ gradeValues: { ...card.gradeValues, [selectedGrade]: v } })}
                        title={`Expected sale price at ${label}`}
                      />
                    </>
                  );
                })()}
              </>
            )}
          </div>
          <div className="comparison-hint">Click a company to grade with it. Green = your pick · purple = best value.</div>

          <div className="inline-comparison__grid">
            {comparisons.map((comp) => {
              const isBest = comp.totalProfit === bestProfit && bestProfit > 0;
              const isSelected = comp.company === selectedCompany;
              return (
                <button
                  type="button"
                  key={comp.company}
                  className={`inline-comp-card${isBest ? ' inline-comp-card--best' : ''}${isSelected ? ' inline-comp-card--selected' : ''}`}
                  onClick={() => onUpdate({ company: comp.company, serviceLevel: null })}
                  title={`Grade this card with ${COMPANY_LABELS[comp.company]}`}
                >
                  <div className="inline-comp-card__company">{COMPANY_LABELS[comp.company]}</div>
                  <div className="inline-comp-card__row">
                    <span className="inline-comp-card__label">Base Fee</span>
                    <span className="inline-comp-card__value">{fmt(comp.totalFees)}</span>
                  </div>
                  <div className="inline-comp-card__row">
                    <span className="inline-comp-card__label">Upcharge</span>
                    <span className="inline-comp-card__value">{fmt(comp.totalUpcharges)}</span>
                  </div>
                  <div className="inline-comp-card__row">
                    <span className="inline-comp-card__label">Total Cost</span>
                    <span className="inline-comp-card__value">{fmt(comp.totalCost)}</span>
                  </div>
                  <div className="inline-comp-card__row" style={{ marginTop: 4, paddingTop: 4, borderTop: '1px solid var(--border)' }}>
                    <span className="inline-comp-card__label">Profit</span>
                    <span className={`inline-comp-card__value ${comp.totalProfit > 0 ? 'profit-positive' : comp.totalProfit < 0 ? 'profit-negative' : ''}`}>
                      {fmt(comp.totalProfit)}
                    </span>
                  </div>
                  <div className="inline-comp-card__row">
                    <span className="inline-comp-card__label">Multiplier</span>
                    <span className={`inline-comp-card__value ${comp.averageMultiplier > 0 ? 'profit-positive' : comp.averageMultiplier < 0 ? 'profit-negative' : ''}`}>
                      {fmtMult(comp.averageMultiplier)}
                    </span>
                  </div>
                  <div className="inline-comp-card__badges">
                    {isSelected && <span className="inline-comp-card__badge inline-comp-card__badge--selected">✓ Your pick</span>}
                    {isBest && <span className="inline-comp-card__badge inline-comp-card__badge--best">★ Best value</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </td>
    </tr>
  );
}
