import { useState } from 'react';
import type { GradingCard, CardCalculation, AppSettings, Submission, GradingCompany } from '../types';
import { COMPANY_LABELS, GRADING_COMPANIES } from '../types';
import { hasAnyPrice, getCardMaxValue, getEligibleTier } from '../gradingCalculator';

interface Props {
  submissions: Submission[];
  activeId: string;                // a submission id, or 'all'
  cards: GradingCard[];            // ALL cards (across submissions)
  calculations: CardCalculation[];
  settings: AppSettings;
  onSelect: (id: string) => void;
  onCreate: (name: string, defaultCompany: GradingCompany | null) => void;
  onUpdate: (id: string, patch: Partial<Submission>) => void;
  onDelete: (id: string) => void;
  onCopy: (id: string, newName: string) => void;   // duplicate a submission + its cards
}

const ALL = 'all';

function fmt(n: number): string {
  return n.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 0 });
}

// Small reusable grading-company dropdown
function CompanySelect({ value, onChange }: { value: GradingCompany | null; onChange: (c: GradingCompany | null) => void }) {
  return (
    <select
      className="submission-edit__company"
      value={value ?? ''}
      onChange={(e) => onChange((e.target.value || null) as GradingCompany | null)}
      title="Default grading company for cards added to this submission"
    >
      <option value="">No default</option>
      {GRADING_COMPANIES.map((c) => (
        <option key={c} value={c}>{COMPANY_LABELS[c]}</option>
      ))}
    </select>
  );
}

export default function SubmissionsPanel({
  submissions, activeId, cards, calculations, settings, onSelect, onCreate, onUpdate, onDelete, onCopy,
}: Props) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [draftCompany, setDraftCompany] = useState<GradingCompany | null>('PSA');
  const [creating, setCreating] = useState(false);
  const [newName, setNewName] = useState('');
  const [newCompany, setNewCompany] = useState<GradingCompany | null>('PSA');

  const startEdit = (sub: Submission) => { setEditingId(sub.id); setDraftName(sub.name); setDraftCompany(sub.defaultCompany); };
  const commitEdit = (id: string) => {
    const name = draftName.trim();
    onUpdate(id, { ...(name ? { name } : {}), defaultCompany: draftCompany });
    setEditingId(null);
  };

  const startCreate = () => {
    setCreating(true);
    setNewName(`Submission #${submissions.length + 1}`);
    setNewCompany(settings.defaultCompany ?? 'PSA');
  };
  const commitCreate = () => {
    onCreate(newName, newCompany);
    setCreating(false);
  };

  const calcById = new Map(calculations.map((c) => [c.cardId, c]));

  // Grading cost and profit for the cards matching a predicate (counted cards
  // only), using the same rules as the summary bar's "Total Grading Charges"
  // and "Best Grade Profit": each card at its expected grade (or the top grade
  // when none is set), and the raw card cost added back when the user has
  // unticked "Remove from profit".
  const deductRaw = settings.deductRawFromProfit ?? true;
  const skipUnpriced = settings.skipUnpricedCards === true;
  const statsFor = (pred: (c: GradingCard) => boolean): { cost: number; profit: number; multiplier: number } => {
    let cost = 0;
    let profit = 0;
    let rawTotal = 0;
    for (const card of cards) {
      if (!pred(card) || !card.includeInTotal) continue;
      if (skipUnpriced && !hasAnyPrice(card)) continue;
      const calc = calcById.get(card.id);
      if (!calc) continue;
      const best = (card.targetGrade != null && calc.grades.find((g) => g.grade === card.targetGrade))
        || calc.grades[calc.grades.length - 1];
      if (!best) continue;
      const rawCost = card.pricePaid || card.rawPrice || 0;
      rawTotal += rawCost * card.quantity;
      cost += best.totalCost * card.quantity;
      profit += (best.profit + (deductRaw ? 0 : rawCost)) * card.quantity;
    }
    return { cost, profit, multiplier: rawTotal > 0 ? profit / rawTotal : 0 };
  };

  const countFor = (pred: (c: GradingCard) => boolean): number =>
    cards.reduce((n, c) => (pred(c) && !c.noGrading && c.includeInTotal && !(skipUnpriced && !hasAnyPrice(c)) ? n + c.quantity : n), 0);

  const includedSubIds = new Set(
    submissions.filter((s) => s.includeInTotal !== false).map((s) => s.id),
  );
  const inIncludedSub = (c: GradingCard) => c.submissionId != null && includedSubIds.has(c.submissionId);

  const allStats = statsFor(inIncludedSub);
  const allCount = countFor(inIncludedSub);
  const signClass = (v: number) => (v > 0 ? 'gain' : v < 0 ? 'loss' : '');

  // ── Minimum-qualification status for the active submission ──
  const activeCards = activeId === ALL ? cards.filter(inIncludedSub) : cards.filter((c) => c.submissionId === activeId);
  const minGroups = new Map<string, { company: GradingCompany; tierName: string; minCards: number; count: number }>();
  for (const card of activeCards) {
    if (card.noGrading || !card.includeInTotal) continue;
    if (skipUnpriced && !hasAnyPrice(card)) continue;
    const company = (card.company ?? settings.defaultCompany ?? 'PSA') as GradingCompany;
    const requestedTierId = card.serviceLevel ?? settings.defaultServiceLevel[company];
    const tier = getEligibleTier(company, requestedTierId, getCardMaxValue(card, company, settings), settings);
    if (!tier?.minCards) continue;   // only tiers that actually have a minimum
    const key = `${company}|${tier.id}`;
    const g = minGroups.get(key) ?? { company, tierName: tier.name, minCards: tier.minCards, count: 0 };
    g.count += card.quantity;
    minGroups.set(key, g);
  }
  const minStatuses = [...minGroups.values()];

  return (
    <div className="submissions-panel">
      <div className="submissions-panel__title">Grading Submissions:</div>

      <div className="submissions-list">
        {submissions.map((sub) => {
          const { cost, profit, multiplier } = statsFor((c) => c.submissionId === sub.id);
          const count = countFor((c) => c.submissionId === sub.id);
          const active = activeId === sub.id;
          const editing = editingId === sub.id;
          const included = sub.includeInTotal !== false;
          return (
            <div
              key={sub.id}
              className={`submission-btn${active ? ' submission-btn--active' : ''}${included ? '' : ' submission-btn--excluded'}`}
            >
              {editing ? (
                <div className="submission-edit">
                  <input
                    className="submission-edit__input"
                    value={draftName}
                    autoFocus
                    onChange={(e) => setDraftName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') commitEdit(sub.id);
                      if (e.key === 'Escape') setEditingId(null);
                    }}
                  />
                  <CompanySelect value={draftCompany} onChange={setDraftCompany} />
                  <button className="submission-edit__btn submission-edit__btn--save" onClick={() => commitEdit(sub.id)} title="Save changes">Save</button>
                  <button
                    className="submission-edit__btn submission-edit__btn--copy"
                    onClick={() => {
                      const name = draftName.trim() && draftName.trim() !== sub.name ? draftName.trim() : `${sub.name} (copy)`;
                      onCopy(sub.id, name);
                      setEditingId(null);
                    }}
                    title="Create a new submission with a copy of these cards"
                  >
                    Copy to new
                  </button>
                  <button className="submission-edit__btn" onClick={() => setEditingId(null)} title="Cancel">Cancel</button>
                  {submissions.length > 1 && (
                    <button
                      className="submission-edit__btn submission-edit__btn--delete"
                      onClick={() => {
                        if (confirm(`Delete "${sub.name}"? Its cards move to another submission.`)) {
                          onDelete(sub.id);
                          setEditingId(null);
                        }
                      }}
                      title="Delete this whole batch"
                    >
                      Delete batch
                    </button>
                  )}
                </div>
              ) : (
                <>
                  <input
                    type="checkbox"
                    className="include-check submission-btn__check"
                    checked={included}
                    onChange={(e) => onUpdate(sub.id, { includeInTotal: e.target.checked })}
                    title={included ? 'Counted in All Submissions total (click to exclude)' : 'Excluded from All Submissions total (click to include)'}
                    aria-label={`Include ${sub.name} in total`}
                  />
                  <div className="submission-btn__wrap">
                    <button className="submission-btn__main" onClick={() => onSelect(sub.id)} title="View this submission">
                      <span className="submission-btn__name">{sub.name}</span>
                      <span className="submission-btn__meta">
                        {sub.defaultCompany ? `${COMPANY_LABELS[sub.defaultCompany]} · ` : ''}{count} card{count !== 1 ? 's' : ''} ·{' '}
                        <span className="submission-btn__cost" title="Total grading cost (fees + expected upcharges)">Cost {fmt(cost)}</span> ·{' '}
                        <span className={signClass(profit)} title="Expected profit">Profit {fmt(profit)}</span> ·{' '}
                        <span className={signClass(multiplier)} title="Total multiplier (Profit ÷ Raw Card Cost)">{multiplier.toFixed(2)}x</span>
                      </span>
                    </button>
                    <div className="submission-btn__actions">
                      <button
                        className="submission-btn__action"
                        onClick={(e) => {
                          e.stopPropagation();
                          onCopy(sub.id, `${sub.name} (copy)`);
                        }}
                        title="Duplicate this submission"
                        aria-label={`Duplicate ${sub.name}`}
                      >
                        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <rect x="5.5" y="5.5" width="8" height="8" rx="1.5" />
                          <path d="M10.5 5.5V3.5A1.5 1.5 0 0 0 9 2H3.5A1.5 1.5 0 0 0 2 3.5V9a1.5 1.5 0 0 0 1.5 1.5h2" />
                        </svg>
                      </button>
                      <button
                        className="submission-btn__action"
                        onClick={(e) => { e.stopPropagation(); startEdit(sub); }}
                        title="Rename or delete this submission"
                        aria-label={`Edit ${sub.name}`}
                      >
                        ✎
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          );
        })}

        <button
          className={`submission-btn submission-btn--all${activeId === ALL ? ' submission-btn--active' : ''}`}
          onClick={() => onSelect(ALL)}
        >
          <span className="submission-btn__name">
            All Submissions
            {includedSubIds.size < submissions.length && (
              <span className="submission-btn__subset"> ({includedSubIds.size}/{submissions.length})</span>
            )}
          </span>
          <span className="submission-btn__meta">
            {allCount} card{allCount !== 1 ? 's' : ''} ·{' '}
            <span className="submission-btn__cost" title="Total grading cost across checked submissions">Cost {fmt(allStats.cost)}</span> ·{' '}
            <span className={signClass(allStats.profit)} title="Total expected profit across checked submissions">Profit {fmt(allStats.profit)}</span> ·{' '}
            <span className={signClass(allStats.multiplier)} title="Total multiplier across checked submissions (Profit ÷ Raw Card Cost)">{allStats.multiplier.toFixed(2)}x</span>
          </span>
        </button>

        {creating ? (
          <div className="submission-edit submission-edit--new">
            <input
              className="submission-edit__input"
              value={newName}
              autoFocus
              placeholder="Submission name"
              onChange={(e) => setNewName(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitCreate();
                if (e.key === 'Escape') setCreating(false);
              }}
            />
            <CompanySelect value={newCompany} onChange={setNewCompany} />
            <button className="submission-edit__btn submission-edit__btn--save" onClick={commitCreate} title="Create submission">Create</button>
            <button className="submission-edit__btn" onClick={() => setCreating(false)} title="Cancel">Cancel</button>
          </div>
        ) : (
          <button className="submission-btn submission-btn--new" onClick={startCreate}>
            + New Submission
          </button>
        )}
      </div>

      {minStatuses.length > 0 && (
        <div className="submission-minimums">
          <div className="submission-minimums__title">Tier minimums {activeId === ALL ? '(all)' : ''}</div>
          {minStatuses.map((s) => {
            const ok = s.count >= s.minCards;
            return (
              <div key={`${s.company}-${s.tierName}`} className={`submission-min${ok ? ' submission-min--ok' : ''}`}>
                {COMPANY_LABELS[s.company]} {s.tierName}: {s.count}/{s.minCards}{' '}
                {ok ? '✓ qualifies' : `· ${s.minCards - s.count} more needed`}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
