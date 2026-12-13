// ───── Changelog ─────
// Human-readable history of notable changes. Newest first. Times are local to
// when the change was committed. Add a new entry at the top of CHANGELOG with
// each release/merge.

export interface ChangeItem {
  time?: string;   // e.g. "19:01" — optional clock time
  text: string;
}

export interface ChangelogRelease {
  version?: string;   // app version this shipped under, if tagged
  date: string;       // display date, e.g. "June 29, 2026"
  items: ChangeItem[];
}

export const CHANGELOG: ChangelogRelease[] = [
  {
    version: '1.4.35.1',
    date: 'December 12, 2026',
    items: [
      { text: 'Table Export CSV now exports only checked cards currently counting toward calculations (excluding unchecked, "No Grading", and skipped unpriced cards) and shows the exact counted card total in the export dialog.' },
    ],
  },
  {
    version: '1.4.35.0',
    date: 'December 1, 2026',
    items: [
      { text: 'Fixed bottom-of-page Company Comparison totals & net profits: Total Fees, Total Upcharges, and Total Cost now properly multiply by card quantity; honors "Remove from profit", "Skip unpriced cards", max-value tier blockers, custom fees/presets, and adds an "Expected" grade tab (default) so numbers reconcile 100% with the Summary Bar.' },
      { text: 'Fixed expanded-row Company Comparison so "Your pick" matches the card row above it (tier blockers, custom fees, and "Remove from profit"), and fixed the table row Profit/Multiplier columns and Grade 10 sort to stay in sync.' },
      { text: 'Fixed Summary Bar & Submissions Panel consistency: excluded "No Grading" cards from card counts and Total Invested, weighted "Avg Each" multiplier by card quantity (respecting "Remove from profit" and break-even cards), and scoped Tier Minimums to counted cards only.' },
      { text: 'Fixed ARS double-upcharge (removed flat upcharges on top of tier step-ups) and aligned CSV export/import math (service levels, effective Grade 10 prices, ROI, and $0 custom fees).' },
    ],
  },
  {
    version: '1.4.34.1',
    date: 'December 1, 2026',
    items: [
      { text: 'Split the summary bar\'s Avg Multiplier box horizontally into "Avg of Total" (Best Grade Profit ÷ Total Raw Card Cost) and "Avg Each" (simple average of each card\'s multiplier) while keeping the bar compact.' },
      { text: 'Added total multiplier (Profit ÷ Raw Card Cost) to each submission tab and the All Submissions total.' },
    ],
  },
  {
    version: '1.4.34.0',
    date: 'December 1, 2026',
    items: [
      { text: 'Round-trip CSV import/export: drop a Grading Calculator Submissions Report CSV right back into the import area on another computer to recreate all submissions, cards, graders, service tiers, custom fees, Grade 9/10 values, expected grades, and PriceCharting links.' },
      { text: 'Re-importing a table Collectr-format CSV exported from the calculator now also preserves its extra grading columns (language, Grade 9/10 prices, company, tier, Pokemon Center flag, and PriceCharting link).' },
    ],
  },
  {
    version: '1.4.33.1',
    date: 'December 1, 2026',
    items: [
      { text: 'Renamed "Apply to All Cards" to "Apply to All Cards in Submission" to match its submission-scoped behavior.' },
    ],
  },
  {
    version: '1.4.33.0',
    date: 'December 1, 2026',
    items: [
      { text: 'Updated PSA grading tiers and re-tier upcharge ladder to December 2026 pricing: Bulk (Collectors Club) $31.99 (15-card min, $500 max), Value $39.99 ($500 max), Standard $59.99 ($1,000 max), Priority $79.99 ($1,500 max), Express $199 ($2,500 max), Super Express $349 ($5,000 max), Premier $599 ($10,000 max), and Premium 1 $999 ($25,000 max).' },
      { text: 'Updated Beckett (BGS) tiers to current official pricing: Base (No Subgrades) $14.95, Base (Subgrades) $17.95, Standard $34.95, Express $79.95, and Priority $124.95.' },
      { text: 'Updated TAG tiers to current official pricing (Value $29.95, Base $39.95, Standard $59.95, Priority $79.95, Express $149.95, Premier $299.95) and refreshed CGC/PSG turnaround estimates.' },
      { text: 'Added per-card max-value tier blockers: service tiers whose max declared/insured value is below a card\'s value are disabled in the tier selector, and cards automatically step up to the lowest eligible tier.' },
      { text: 'Updated upcharge modeling: CGC now computes tier-bump upcharges (including Unlimited Value above $100k) when graded value exceeds a tier cap, matching PSA; Beckett, TAG, and PSG remain $0 value upcharge.' },
      { text: 'Lorcana & typo-tolerant price lookup: added Disney Lorcana set/Lorcast lookup support, embedded game detection (e.g. typing "pocahantas and meeko lorcana 227" in the card name box), "&" ↔ "and" normalization, and minor-typo fuzzy matching.' },
      { text: 'Fixed copied-submission editing & totals: unchecking cards now updates the submission tab card count, editing a submission\'s grader via ✎ updates its cards immediately, and "Apply to All Cards", presets, and Select All / Clear now scope to the active submission instead of overwriting other submissions.' },
    ],
  },
  {
    version: '1.4.32.0',
    date: 'November 30, 2026',
    items: [
      { text: 'Submissions panel: added a checkbox next to each submission so you can include or exclude whole submissions from the "All Submissions" total (matching the card checkboxes).' },
      { text: 'Submissions panel: each submission now displays its total grading cost (fees + expected upcharges) alongside profit, and "All Submissions" sums both grading cost and profit across all checked submissions.' },
      { text: 'Submissions panel: added a one-click duplicate button directly on each submission card so you can copy a submission and edit it without opening the edit menu.' },
      { text: 'New "Export Selected Submissions (CSV)" button under the import area: exports all checked submissions as a formatted spreadsheet report with a top Summary + Grand Total table followed by itemized cards and subtotals per submission.' },
    ],
  },
  {
    version: '1.4.31.0',
    date: 'November 22, 2026',
    items: [
      { text: 'New "Skip unpriced cards" checkbox under Total Grading Charges. When on, cards whose lookup found no prices at any grade are left out of every total (card count, fees, upcharges, profit) and out of the submission tab totals — there is nothing to grade toward, so their fees only inflated the cost. The count of skipped cards is shown next to the box.' },
    ],
  },
  {
    version: '1.4.30.0',
    date: 'November 22, 2026',
    items: [
      { text: 'Fixed: editing the name (or number / set) of a card that already matched a PriceCharting page did nothing on 🔍 — it just refreshed the old page. A card now remembers what it was linked under; once you change those details the PC link shows struck through and 🔍 searches again with the new text.' },
    ],
  },
  {
    version: '1.4.29.0',
    date: 'November 22, 2026',
    items: [
      { text: 'Fixed: the submission tab totals disagreed with Best Grade Profit. They now use the same rule: each card at its expected grade (not always the top grade), and the raw card cost is added back when "Remove from profit" is unticked.' },
      { text: 'Fixed: printing words typed after a set-code number ("son goku st01-004 alt art") were read as a set name and ignored, so the base print was chosen.' },
      { text: 'Event / promo prints: "promo", "promos", "tournament", "special tournament promo", "regionals", "judge" etc. on a set-coded card find the print filed in the game\'s promo sets (e.g. "son goku fb07-104 tournament" → the Special Tournament Promo page), while "alt art" still picks the booster\'s [Alternate Art].' },
    ],
  },
  {
    version: '1.4.28.0',
    date: 'November 22, 2026',
    items: [
      { text: '"secret rare" / "scr" now selects the [Alternate Art] print (e.g. "family st01-015 secret rare").' },
      { text: 'Event prints are found in their promo sets: adding "regionals", "nationals", "judge", "winner", "finalist", "tournament", "store" or "event" to a set-coded card (e.g. "vegeta fb02-133 regionals") also searches the game\'s promo sets and prefers that print.' },
    ],
  },
  {
    version: '1.4.27.0',
    date: 'November 22, 2026',
    items: [
      { text: 'Fixed: a card set to Beckett or TAG was still valued and profit-calculated at the PSA 10 price. Grade 10 now defaults to the grader\'s own 10 (BGS 10 for Beckett, TAG 10 for TAG) whenever the price lookup found one; the Grade 10 column shows that price with a small label and edits it directly. The 10 ▸ dropdown lets you switch a card back to the PSA 10 price explicitly.' },
      { text: 'The company comparison panel values each grader at its own 10 as well, so Beckett vs PSA profit is an apples-to-apples comparison.' },
      { text: 'Grader 10 prices (BGS 10, BGS Black Label, CGC Pristine, TAG 10, ACE 10) are only imported when PriceCharting has recorded at least one sale at that grade. Its price table shows an estimate for every grade, which previously appeared as if it were a real BGS 10 market price.' },
      { text: 'Lookup understands printings and rarity shorthand for Dragon Ball, One Piece and Gundam: "sr star" / "SR★" / "alt art" / "aa" / "parallel" find the [Alternate Art] print, "spr" / "saa" the Super Alternate Art, "manga", "wanted", "foil", "gold" / "silver", and Gundam\'s LR+ / LR++ tiers. Bare rarity codes (SR, SEC, L, R, C, UC) are ignored. Without a printing word, the base print is chosen.' },
      { text: 'Dragon Ball Fusion World energy markers (E-43, E01-10) now resolve to their PriceCharting set.' },
      { text: 'Gundam Card Game cards are supported (GD01-024, ST01-001 style numbers; "Gundam" added to the game list).' },
    ],
  },
  {
    version: '1.4.26.0',
    date: 'November 22, 2026',
    items: [
      { text: 'Fixed: the Custom $ per-card price in the company bar was silently ignored for any card that had a tier set on it (which "Apply to All Cards" does to every card). The global custom price now applies to every card unless that card has its own custom price or preset.' },
      { text: 'Every card row now has an always-visible, editable grading price box next to its tier dropdown. Type a value to give that card its own price; press ✕ to go back to the tier price. Dashed = tier/global price, solid = this card\'s own price.' },
      { text: 'Grading price presets: save named flat prices (e.g. "Beckett show special $18") in Settings → Grading Price Presets, or via the new Presets… menu in the company bar. Pick a preset from any card\'s tier dropdown, or apply it to all cards at once. Editing a preset\'s price updates every card using it.' },
      { text: 'Added a Beckett Bulk tier at $18/card.' },
      { text: '"Apply to All Cards" now also clears per-card custom prices, so the chosen tier is what every card is actually charged.' },
    ],
  },
  {
    version: '1.4.25.0',
    date: 'September 14, 2026',
    items: [
      { text: 'Paste a PriceCharting link as the card name and press 🔍: the row fills itself with the card\'s name, number, set, game, language and prices straight from that page. Works for new cards and existing rows.' },
      { text: 'Cards remember their PriceCharting page. Once a card is linked (from a paste or a search match), 🔍 and Lookup All refresh prices from that exact page instead of searching again. Press the small ✕ next to the PC link to unlink and search by name.' },
    ],
  },
  {
    version: '1.4.24.0',
    date: 'September 14, 2026',
    items: [
      { text: 'Price lookup now supports Dragon Ball (Fusion World + Super), One Piece and Digimon cards. Their numbers carry the set code (FB10-059, OP05-119, BT12-001), so typing name + number finds the card with no Set needed - the game is detected from the number.' },
      { text: 'Lookup All no longer stalls: a card the bot-protected search can\'t find is reported as "No match" with a hint, instead of a block error that made the batch wait a minute and retry. Only genuine rate limits are retried.' },
    ],
  },
  {
    version: '1.4.23.0',
    date: 'September 14, 2026',
    items: [
      { text: 'Price lookup no longer needs a Set. Typing just "pikachu 227" (name + number) now works: the card database TCGdex tells us which sets hold that name and number, and the card is found on PriceCharting\'s listing for those sets. Promo numbers like SM227 / SWSH039 are recognised.' },
      { text: 'Lookups are faster and lighter: set listings are filtered by card number (one small page) instead of paging through the whole set.' },
    ],
  },
  {
    version: '1.4.22.0',
    date: 'September 14, 2026',
    items: [
      { text: 'Price lookup works again. PriceCharting put its search endpoint behind a bot challenge (the real cause of the "rate limited" errors), while card pages and set listings stayed open. Lookups now resolve the card\'s Set to PriceCharting\'s set listing and find the card there, so no search endpoint is used. Fill in the Set (and Card #) for best results; a lookup with no Set falls back to the old search and may still be blocked.' },
      { text: 'The lookup now sends the card\'s name, number, set, game and language as separate fields, and a wrong card number in the right set reports "No cards found" instead of a misleading block error.' },
    ],
  },
  {
    version: '1.4.21.0',
    date: 'September 14, 2026',
    items: [
      { text: 'Price lookup rebuilt to stop PriceCharting rate limits. Results are now cached (edge + optional Redis), a single request-per-second limit is shared across every server instance, each lookup tries far fewer query variants (cheap autocomplete first), and Google is no longer scraped from the server. Supports the official PriceCharting API when a token is configured (see README), with the page scrape for PSA 1-6 / premium 10s left in but off by default in API mode.' },
      { text: 'Lookup All now honours PriceCharting\'s retry-after hint, distinguishes "rate limited" from "blocked", and stops the batch after repeated limits instead of hammering every remaining card. Re-running picks up cached results instantly.' },
    ],
  },
  {
    version: '1.4.20.4',
    date: 'July 3, 2026',
    items: [
      { text: 'Account menu: on the beta site, a "Production site" link back to the main site now appears (mirrors the "Beta site" link shown on production).' },
    ],
  },
  {
    version: '1.4.20.3',
    date: 'July 3, 2026',
    items: [
      { text: 'New Card: the name field is now focused automatically, so you can start typing right after clicking "+ New Card" instead of clicking into the box first.' },
    ],
  },
  {
    version: '1.4.20.2',
    date: 'July 3, 2026',
    items: [
      { text: 'Account header (PRO tag etc.) restored to the same look as the Portfolio tool — the page-font fix no longer applies inside the shared site header.' },
    ],
  },
  {
    version: '1.4.20.1',
    date: 'July 3, 2026',
    items: [
      { text: 'Grading Submissions panel (and all buttons/inputs) now use the same font as the rest of the page — browsers were rendering form controls in their default font.' },
    ],
  },
  {
    version: '1.4.20.0',
    date: 'July 3, 2026',
    items: [
      { text: 'Comp / manually-granted tiers now show a "Granted" tag (they have no Stripe subscription, so no manage cog).' },
    ],
  },
  {
    version: '1.4.19.0',
    date: 'July 3, 2026',
    items: [
      { text: 'Active subscribers get a cog next to their tier that opens the Stripe billing portal to manage, upgrade, or cancel their subscription.' },
    ],
  },
  {
    version: '1.4.18.0',
    date: 'July 3, 2026',
    items: [
      { text: 'Header: the brand lockup is now a separate icon + larger SHINY CARDBOARD wordmark, matching the main site.' },
    ],
  },
  {
    version: '1.4.17.0',
    date: 'July 3, 2026',
    items: [
      { text: 'Account menu: the "Upgrade to Pro" line now matches the main site’s two-line spacing (title above a dimmed price/benefits sub-line).' },
    ],
  },
  {
    version: '1.4.16.0',
    date: 'July 3, 2026',
    items: [
      { text: 'The account menu’s "Upgrade to Pro" line now shows the price and "Ad Free", and launch VIPs see their 50%-off price before checkout.' },
    ],
  },
  {
    version: '1.4.15.0',
    date: 'July 3, 2026',
    items: [
      { text: 'The ad box now notes "Subscribe to Pro to Remove Ads" under its label.' },
    ],
  },
  {
    version: '1.4.14.0',
    date: 'July 1, 2026',
    items: [
      { text: 'New header in full parity with the main site: the gold Shiny Cardboard logo lockup plus a complete account menu (VIP and tier badges, Upgrade to Pro, Manage subscription, Beta site link, promo code redemption, and Donate).' },
      { text: 'The header Beta badge now also shows on the Vercel git-beta preview host, matching the main site.' },
      { text: 'Fixed the bottom ad row on mobile: ads now stack vertically (matching the main site) instead of crushing the native banner into a narrow column.' },
      { text: 'Added "Our socials" to the account menu (under Donate): Instagram and X, matching the main site.' },
      { text: 'Ads are now pushed further below the tool (more so on mobile) and wrapped in an outlined box labelled "Ads Help Us Pay the Bills", so it is clear those images are advertisements.' },
      { text: 'Fixed the settings cog on mobile/small windows: it now sits below the site header instead of overlapping the navigation menu.' },
      { text: 'Account-menu icons now use the same colours as the main site (green tier check, purple promo/socials, yellow donate, red sign-out).' },
    ],
  },
  {
    version: '1.4.13.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Moved the + Add Card button to the left of the search box. Tidied the price-lookup confirmation ("Found. Base Set #4 - Filled in Set & Card #") and swapped em dashes for hyphens in status messages.' },
    ],
  },
  {
    version: '1.4.12.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Resilience: if the Firebase config is ever missing at build time, the app now loads with a clear console error instead of showing a blank white page.' },
    ],
  },
  {
    version: '1.4.11.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Memory hardening: the ad banners stop their background height-polling after load instead of running a timer forever, and repeated re-renders no longer thrash the ad listeners.' },
    ],
  },
  {
    version: '1.4.10.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Sign-in / create-account dialog now has a Show/Hide toggle so you can see your password as you type.' },
    ],
  },
  {
    version: '1.4.9.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Launch VIP: early adopters (June–July 2026 signups) now get a VIP badge in the header, shared across the site and tools.' },
    ],
  },
  {
    version: '1.4.8.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Header restyled to match the main ShinyCardboard site (spacing, fonts, buttons). Sign-in dialog gets a full-width "Sign up" button, and the passwordless "email me a sign-in link" message is now branded too.' },
    ],
  },
  {
    version: '1.4.7.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Sign-up now asks you to confirm your password (type it twice), and password-reset emails are branded to match the verification email.' },
    ],
  },
  {
    version: '1.4.6.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Email sign-up now sends a branded ShinyCardboard verification email (logo + one-tap verify button), falling back to the plain email if the branded sender is unavailable.' },
    ],
  },
  {
    version: '1.4.5.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Ad keys are now channel-aware: the beta site serves its own Adsterra units and production serves the live ones, selected automatically by domain — same code on both.' },
    ],
  },
  {
    version: '1.4.4.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Ads that don\'t fill (no inventory / VPN / blocked) now collapse instead of showing an empty white box — the bottom ad row only appears when a real ad loads.' },
    ],
  },
  {
    version: '1.4.3.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Sign-in now offers email + password and a passwordless "email me a link" option alongside Google — matching the main site. Same shared account across the site and tools.' },
    ],
  },
  {
    version: '1.4.2.0',
    date: 'July 1, 2026',
    items: [
      { text: 'Embedded into ShinyCardboard under /calculator: shared Firebase login, Adsterra ads (hidden for Pro), base-path-aware API.' },
    ],
  },
  {
    version: '1.4.1.0',
    date: 'June 30, 2026',
    items: [
      { text: 'Version 1.4.1 — rolls up the recent work: premium expected grades (per-company Black Label / TAG Pristine / CGC Pristine) with a "Default Expected Grade" setting and per-card premium buttons; TAG 10 Pristine added (CGC 10 / SGC 10 removed); lookup auto-fills an empty Set and Card # from the match with a confirmation; theme-aware checkboxes; slower/smoother gold & silver plaques with an end-of-sweep sparkle and a new silver tier; and a "Copy to new" submission action.' },
    ],
  },
  {
    version: '1.4.0.10',
    date: 'June 30, 2026',
    items: [
      { text: 'Added a "Default Expected Grade" setting (under Default Company) — pick any grade 1–10 or a premium 10+ (BGS Black Label, TAG 10 Pristine, CGC Pristine). New cards start at that grade; a premium default also points the card at that grader so it values correctly (handy for non-Pokémon sets like Dragon Ball).' },
      { text: 'On each card\'s expected-grade picker, a premium button now sits left of the 10 button named for the card\'s grader (Beckett → Black Label, TAG/CGC → Pristine). Premium values only count for cards graded by that company.' },
      { text: 'Submissions: the edit panel now has a "Copy to new" button that duplicates the submission and all its cards into a fresh submission with a new name.' },
    ],
  },
  {
    version: '1.4.0.9',
    date: 'June 30, 2026',
    items: [
      { text: 'Added TAG 10 Pristine to the premium "10" grade list (captured from PriceCharting like BGS Black Label and CGC Pristine), and removed the CGC 10 and SGC 10 options.' },
    ],
  },
  {
    version: '1.4.0.8',
    date: 'June 30, 2026',
    items: [
      { text: 'Price lookup now also fills in an empty Card # from the match (alongside the Set), and shows a green confirmation of what was found and filled — e.g. “✓ Found Venusaur · Base Set #15 — filled in set & card # for you” — so you can tell the search matched the right card from just the name.' },
    ],
  },
  {
    version: '1.4.0.7',
    date: 'June 30, 2026',
    items: [
      { text: 'When a price lookup finds a card and the Set field was left empty, it’s now auto-filled with the matched card’s set (read from the PriceCharting result) — a quick way to confirm the right card was found.' },
    ],
  },
  {
    version: '1.4.0.6',
    date: 'June 30, 2026',
    items: [
      { text: 'Made the multiplier-plaque sparkle bigger and moved it just outside the top-right corner of the tag.' },
    ],
  },
  {
    version: '1.4.0.5',
    date: 'June 30, 2026',
    items: [
      { text: 'Checkboxes now match the app theme — in light mode they render as light boxes instead of dark ones (native controls were following the OS theme).' },
      { text: 'The gold and silver multiplier plaques shine more slowly with a smoother gradient, and now give off a little sparkle each time the sheen reaches the right edge.' },
    ],
  },
  {
    version: '1.4.0.4',
    date: 'June 30, 2026',
    items: [
      { text: 'Removed the "Include Half Grades" toggle from Settings — it didn’t produce the intended result. Half-grade columns can still be toggled individually in the grade list.' },
    ],
  },
  {
    version: '1.4.0.3',
    date: 'June 30, 2026',
    items: [
      { text: 'Expanded the March 2026 history below with the full detail of that month’s work — the initial release, the PriceCharting lookup and all its matching/language/rate-limit/sealed-product fixes, sortable headers, profit row highlights, eBay comps, CSV export, and more — reconstructed from the GitHub commit history.' },
    ],
  },
  {
    version: '1.4.0.2',
    date: 'June 30, 2026',
    items: [
      { text: 'Removed the "owed now at raw value" line from the Upcharges box — upcharges are always assessed on the graded value, so the raw-value figure was misleading.' },
    ],
  },
  {
    version: '1.4.0.1',
    date: 'June 30, 2026',
    items: [
      { text: 'Added a "Raw Card Cost" bubble to the summary header showing how much raw card cost is being deducted from profit. It has a "Remove from profit" checkbox (on by default) — uncheck it to see the grading profit without the cost of the raw cards.' },
    ],
  },
  {
    version: '1.4.0.0',
    date: 'June 30, 2026',
    items: [
      { text: 'Version 1.4 — a cleanup-and-polish milestone rolling up the recent UI work: the split summary bubbles (Submission Fees / Upcharges / Total Grading Charges), 2026 grader fees, the "Custom $" toolbar price, the unified dollar steppers with theme-aware arrows, and the PKC stamp fix.' },
      { text: 'Multiplier badges now have a silver tier: over 5x shows a brushed-silver plaque, over 10x the gold plaque, and over 20x the cosmos badge.' },
    ],
  },
  {
    version: '0.1.3.6.15',
    date: 'June 30, 2026',
    items: [
      { text: 'Moved the quantity stepper arrows flush against the number box.' },
    ],
  },
  {
    version: '0.1.3.6.14',
    date: 'June 30, 2026',
    items: [
      { text: 'Stepper arrows now adapt to the theme: dark mode uses a dark-purple button with a near-white arrow, while light mode keeps the light-purple button with a dark-purple arrow.' },
    ],
  },
  {
    version: '0.1.3.6.13',
    date: 'June 30, 2026',
    items: [
      { text: 'Tightened the quantity stepper: smaller up/down arrows sitting closer to the number.' },
    ],
  },
  {
    version: '0.1.3.6.12',
    date: 'June 30, 2026',
    items: [
      { text: 'Every dollar field (price paid, raw price, each grade-price column, the expected price, and custom grading prices) now uses the same up/down arrow buttons as the quantity stepper instead of the browser\'s native spinner.' },
      { text: 'On those dollar fields the arrows stay hidden until you click into the box, and clicking them jumps the value to the nearest whole dollar. The quantity column keeps its always-visible stepper.' },
      { text: 'The browser\'s default number-spinner arrows are now hidden on every numeric field across the site.' },
    ],
  },
  {
    version: '0.1.3.6.11',
    date: 'June 30, 2026',
    items: [
      { text: 'Clarified the Upcharges box: the headline now reads "at expected grade", and the secondary line is labelled "owed now at raw value" so it\'s clear it\'s the upcharge based on the card\'s current ungraded value (often $0) versus the projected upcharge once it grades up.' },
    ],
  },
  {
    version: '0.1.3.6.10',
    date: 'June 30, 2026',
    items: [
      { text: 'The PKC (Pokémon Center) stamp button now appears only on cards that actually have a known stamped variant (or one already marked/detected as stamped). The faded "ghost" button that showed on every other Pokémon card is gone.' },
    ],
  },
  {
    version: '0.1.3.6.9',
    date: 'June 30, 2026',
    items: [
      { text: 'Reworked the summary header into separate bubbles: Submission Fees, Upcharges, and a Total Grading Charges total. The total now includes the value-based upcharge owed at each card\'s expected grade (so a card valued at grade 10 counts its grade-10 upcharge). Total Invested and Best Grade Profit boxes were tightened to fit their numbers.' },
      { text: 'Added a "Custom $" button to the grading-company toolbar to set your own flat grading price for every card on a default tier (the same global override that lived in Settings).' },
      { text: 'The per-card comparison now shows an editable "expected price" next to the grade selector, so you can value a card at a grade even when that grade isn\'t a visible column.' },
      { text: 'Updated TAG, Beckett (BGS), and CGC fee tiers to 2026 pricing. TAG: Basic $22 (10-card min), Standard $39, Express $59, Priority $149, Walkthrough $299. BGS: Economy $20, Standard $50, Express $100, Rush $150, Premium $250. CGC: Bulk $17 (25-card min), Economy $20, Standard $55, Express $100, Walk Through $300. These graders price by tier (declared value sets the minimum tier) rather than flat value add-ons.' },
    ],
  },
  {
    version: '0.1.3.6.8',
    date: 'June 30, 2026',
    items: [
      { text: 'The per-card comparison is now interactive: click a company to grade with it (it syncs the company dropdown). Your pick is outlined green, the best value purple.' },
      { text: 'The comparison’s grade buttons now set an "expected grade" for the card: grade columns above it grey out, and the summary totals value the card at that grade.' },
    ],
  },
  {
    version: '0.1.3.6.7',
    date: 'June 30, 2026',
    items: [
      { text: 'Grading Submissions (beta): group cards into named batches you ship to graders. One submission is active at a time and drives the table; an "All Submissions" view shows the combined total. Per-submission profit and card counts show on each batch, and tier minimums (e.g. PSA Value Bulk’s 20) are flagged as qualifying or short.' },
      { text: 'Each submission has its own default grading company (chosen when you create it); cards added to that batch default to it. The app now defaults to PSA on a fresh start.' },
      { text: 'Added Premier Card Grading (PSG) as a grading company — Bulk 50+ ($14.95), Standard ($19.95), Express ($49.95), no value upcharges. Removed the "None" company option.' },
      { text: 'Replaced the Scoring column with an Upcharge column that shows each card’s tier/upcharge guidance (extra cost if it needs a higher tier, "consider Express/Walk Through", avoided upcharge, or overpaying).' },
      { text: 'Changing a card’s company now resets its service level to that company’s default, so the tier and calculation follow the new company.' },
      { text: 'Added grader promo codes in Settings: each code is a % off or a flat price, scoped to a grader and (optionally) a tier. Toggle one on and it applies to that grader\'s fees in the calculations and comparison. Seeded the known PSG codes (PSASUX → flat $17 Standard, EXPRESS20 → flat $20 Express), off by default.' },
    ],
  },
  {
    version: '0.1.3.6.6',
    date: 'June 30, 2026',
    items: [
      { text: 'Price lookup now also captures premium "10" grades — Beckett Black Label, CGC Pristine, TAG 10, SGC 10, ACE 10 — from the same page.' },
      { text: 'Added a per-card "10 ▸" selector to value a card at one of those premium grades. PSA 10 stays the default; the premium is opt-in.' },
    ],
  },
  {
    version: '0.1.3.6.5',
    date: 'June 29, 2026',
    items: [
      { text: 'Added a "Grades" button to the toolbar to show/hide grade columns (1–10) without opening Settings.' },
      { text: 'The per-card comparison now has quick 10 / 9 buttons plus an "8 or lower" dropdown (grades 8–1) that feeds the calculation.' },
      { text: 'Price lookup now pulls low grades (PSA 1–6) from PriceCharting’s full grade table, so e.g. a PSA 1 Base Set Charizard now populates.' },
    ],
  },
  {
    version: '0.1.3.6.4',
    date: 'June 29, 2026',
    items: [
      { text: 'The build now fails unless this changelog has an entry for the current version — so every versioned release that reaches the site is recorded here.' },
    ],
  },
  {
    version: '0.1.3.6.3',
    date: 'June 29, 2026',
    items: [
      { text: 'Added this Changelog page, linked from the bottom of the Settings panel.' },
    ],
  },
  {
    version: '0.1.3.6.2',
    date: 'June 29, 2026',
    items: [
      { time: '19:01', text: 'New "compose before adding" flow — Add Card now stages a card in a highlighted row above the table so you can fill it in, search prices, and review before confirming.' },
      { time: '19:01', text: 'Pokémon Center (PKC) stamp button now shows by default only on cards that actually have a stamped variant (27-card list from PriceCharting); other Pokémon get a faded affordance, and a price-search match auto-enables it.' },
      { time: '19:01', text: 'Multiplier column art — 10x+ shows as a shiny gold plaque, 20x+ as a cosmos-themed glowing button.' },
      { time: '18:38', text: 'Combined the fee stats into one Grading Cost box (current total, with current vs potential top-grade upcharges broken out); compacted Total Cards and Avg Multiplier.' },
      { time: '18:32', text: 'Custom quantity stepper with styled up/down buttons; the down arrow is hidden at quantity 1.' },
      { time: '18:24', text: 'Show the per-card "avoided upcharge" so the value of submitting at a higher tier is visible.' },
      { time: '18:21', text: 'Split grading fees into Submission Fees and Estimated Upcharges.' },
      { time: '08:34', text: 'Added custom grading prices (global + per-card), corrected PSA pricing to the February 2026 chart, and added an accurate tier-bump upcharge estimator with an "consider Express" recommendation.' },
      { time: '07:55', text: 'Clarified that Best Grade Profit is shown after grading fees.' },
      { time: '07:45', text: 'Fixed price lookup matching the wrong card for language-tagged names (e.g. "Armored Mewtwo (JP)").' },
      { time: '07:40', text: 'Added per-card Quantity and an include-in-totals checkbox, with Select All / Clear All.' },
      { time: '07:24', text: 'Moved the delete button to the left, next to each card’s name.' },
    ],
  },
  {
    version: '0.1.3.6',
    date: 'March 14, 2026',
    items: [
      { text: 'Hardened price lookup against wrong matches. Sealed products (packs, boosters, tins, bundles, decks) are now hard-filtered out of results, and the search runs a full card-number query with an early “name + number” variant.' },
      { text: 'A card-number mismatch is now disqualifying — a result whose card number doesn’t match takes a −300 scoring penalty, so a wrong-numbered card can no longer win the match.' },
    ],
  },
  {
    version: '0.1.3.5',
    date: 'March 13, 2026',
    items: [
      { text: 'The eBay sold-listings search now appends the grading company and “Grade 10” to the query, so the comps you see are for the graded card rather than the raw one.' },
    ],
  },
  {
    version: '0.1.3.4',
    date: 'March 13, 2026',
    items: [
      { text: 'Fixed the price-lookup button so it’s reliably visible on every row, relocated the eBay link, and added a Clear All button to empty the table in one click.' },
    ],
  },
  {
    version: '0.1.3.3',
    date: 'March 13, 2026',
    items: [
      { text: 'Added an eBay sold-listings button to each card row for a quick recent-comps check.' },
    ],
  },
  {
    version: '0.1.3.2',
    date: 'March 13, 2026',
    items: [
      { text: 'Added CSV export in a Collectr-compatible layout, so your worked-up list can be re-imported into your collection tracker.' },
    ],
  },
  {
    version: '0.1.3.1',
    date: 'March 13, 2026',
    items: [
      { text: 'Added a per-company fee-info popover that lays out each grader’s service tiers and value upcharges at a glance.' },
    ],
  },
  {
    version: '0.1.3',
    date: 'March 13, 2026',
    items: [
      { text: 'Tied the header version number to package.json so it always reflects the deployed build.' },
      { text: 'Switched the profit row highlights from a gradient to a solid tint for better readability, and lowered the default green profit threshold from $100 to $50.' },
    ],
  },
  {
    version: '0.1.2.10',
    date: 'March 13, 2026',
    items: [
      { text: 'Added a G9 / G10 toggle under Settings → Row Profit Highlights to choose which grade’s profit drives the green/yellow/red row colors (defaults to Grade 10).' },
    ],
  },
  {
    version: '0.1.2.9',
    date: 'March 13, 2026',
    items: [
      { text: 'Profit-based row highlights with configurable thresholds: green when profit ≥ the green threshold, yellow when ≥ the yellow threshold, red below — driven by Grade 10 profit after fees, with a subtle left-border and tint. Thresholds are editable per-color in Settings.' },
    ],
  },
  {
    version: '0.1.2.8',
    date: 'March 13, 2026',
    items: [
      { text: 'Sortable table headers — click any column (Card Name, Game, Set, Paid, Raw, plus each visible grade’s price, profit, and multiplier) to cycle ascending → descending → unsorted, with a sort indicator on the header and the active sort shown in the footer.' },
    ],
  },
  {
    version: '0.1.2.7',
    date: 'March 13, 2026',
    items: [
      { text: 'The matched PriceCharting card now persists across page reloads — the matched title and link are stored on the card, so the “Matched: …” text and PriceCharting link stay visible after a refresh.' },
    ],
  },
  {
    version: '0.1.2.6',
    date: 'March 13, 2026',
    items: [
      { text: 'Price-lookup reliability: handle PriceCharting redirects (an exact match jumps straight to the card page), add an autocomplete-endpoint fallback, and add a “name + number” query variant — fixing cards like Slowpoke 116 that failed with the full set name.' },
      { text: 'Language-aware scoring penalizes foreign-language results when you’re searching an English card (−120), fixing cases like Charmander #044 matching the Japanese promo instead of the English one.' },
      { text: 'Added the Pokémon Center (PKC) stamp toggle on Pokémon rows — it adds “pokemon center” to the search and prices the stamped variant separately, with a ±80 scoring nudge to avoid stamped/unstamped mismatches.' },
    ],
  },
  {
    version: '0.1.2.5',
    date: 'March 8, 2026',
    items: [
      { text: 'Card number is now the dominant factor in search scoring, with slash card numbers (e.g. 008/025) handled as query variants. Also fixed the Set column width.' },
    ],
  },
  {
    version: '0.1.2.4',
    date: 'March 8, 2026',
    items: [
      { text: 'Sealed-product results are penalized in search scoring (and bonus points when a result’s title contains the exact card number from the query).' },
      { text: 'Upcharges are now computed from the declared submission (raw) value — the way PSA actually charges them — instead of the expected graded price.' },
      { text: 'Your edited fee overrides are now actually applied throughout the calculations (base fee, comparisons, and batch comparisons).' },
      { text: 'Multiplier and profit fall back to the raw market price as the cost basis when no price paid is entered; an entered price paid takes priority.' },
    ],
  },
  {
    version: '0.1.2.3',
    date: 'March 8, 2026',
    items: [
      { text: 'Japanese/foreign card detection and language-aware search: language is detected from the card name (Unicode script and (JP)/(KR) tags) and the matching language keyword is added to the query so PriceCharting returns the right category. Added a Default Language setting applied to new and imported cards.' },
      { text: 'Fixed an &-entity bug in lookup URLs that was redirecting to a search page instead of the product page (the “Kingdra” bug).' },
    ],
  },
  {
    version: '0.1.2.2',
    date: 'March 8, 2026',
    items: [
      { text: 'Added rate limiting so batch lookups stop getting blocked by PriceCharting: a server-side throttle that detects 403/429/503 responses, plus client-side backoff (2s between cards, retries at 5s and 10s on a 429).' },
    ],
  },
  {
    version: '0.1.2',
    date: 'March 7, 2026',
    items: [
      { text: 'Added a Google “site:pricecharting.com” search fallback for when PriceCharting blocks direct server requests, so lookups still resolve to the right card page.' },
      { text: 'Improved match accuracy: results are relevance-scored instead of taking the first hit, parenthetical details (Full Art, JP) are kept for disambiguation, and query variants (VMAX↔V-MAX, Mega↔M, apostrophe removal) are tried. Fixes wrong matches like Kingdra ex → Charizard EX.' },
    ],
  },
  {
    version: '0.1.1',
    date: 'March 7, 2026',
    items: [
      { text: 'Added PriceCharting price lookup — auto-populate raw, PSA 9, PSA 10, and other grade prices through a Vercel serverless proxy, per-card or batched, applied non-destructively so it won’t overwrite your edits.' },
      { text: 'Added a per-card “No Grading” option — those cards stay in the list for reference but are excluded from fee, profit/multiplier, and comparison calculations, and the row is dimmed.' },
      { text: 'Improved mobile CSV upload compatibility (explicit Choose File button and broader MIME handling), added the Pokéball calculator logo, and configured Vercel deployment.' },
    ],
  },
  {
    version: '0.1.0',
    date: 'March 7, 2026',
    items: [
      { text: 'Initial release — a grading-profitability calculator for PSA, TAG, Beckett, ARS, and CGC with hardcoded and user-editable fee structures.' },
      { text: 'Core features: CSV/text portfolio imports (Collectr & TCGPlayer), inline editing, per-card and global company selection, profit and multiplier columns, inline and summary company-comparison views, dark/light theme, and settings for grade visibility, service levels, and fee overrides.' },
    ],
  },
];
