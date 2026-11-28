# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Rumo" (package name `financy`) is a simple personal expense planner: Next.js 16 App Router, React 19, TypeScript,
Tailwind 4. The user is **paid by the hour**: they log what they earned each worked day and watch the month's pay grow,
plus **fixed monthly expenses**, **installment purchases** and **one-off expenses**, and see what this month costs, what the coming months
already have committed, and whether the income covers them. One page (`/`,
`app/_dashboard/`). All data lives in the browser's **localStorage**; there is no backend, database or login.

> History: earlier versions had Supabase auth + Postgres, workspaces/profiles, a salary split between two people,
> spending categories with budgets, a division history, investments, PJ and goals. They were removed on purpose to
> keep the app simple and **stay removed** — don't restore them. Old localStorage keys (`financy:*`) are left
> untouched and unused.

## Commands

```bash
npm run dev      # start dev server
npm run build    # production build
npm run start    # run production build
npm run lint     # ESLint (eslint-config-next core-web-vitals + typescript)
npm test         # vitest (money and month rules in services/)
```

No environment variables are needed.

## Architecture

```
Component ("use client")
  → actions/*.actions.ts        plain function (NOT "use server") — zod-parse, call service, return {error}
  → services/*.service.ts       business rules and derived view models (pure where possible)
  → repositories/*.repository.ts  read/write one localStorage key, zod-validated
  → lib/local-storage/storage.ts  get/set + change notification
```

- Reading: `app/_dashboard/use-stored-data.ts` uses `useSyncExternalStore` over the raw stored strings, so every
  write (this tab or another) re-renders the dashboard. No event buses, loading states or manual reloads.
- **Invalid stored data throws** instead of falling back to empty — otherwise the next write would wipe it. The
  dashboard then shows an error card with the backup import.
- `dashboard.tsx` derives everything (month summary, forecast, balances, timeline, insights) in one `useMemo` and
  passes it down; cards don't read storage.
- The selected month is `?mes=2026-11` (`use-selected-month.ts`). **The month selector in the hero is the only place
  that changes it, and every card follows it** (owner's request): calendar and accumulated show that month's pay
  cycle; forecast, savings, installment insights and timeline start at it. Don't add arrows, "open month" buttons or
  clickable months elsewhere.
- **Bills are paid on the 10th of the following month** (credit card due date), and the pay cycle closing on the 25th
  arrives before then. So the app's "current month" is `openMonthKey(today)` (`lib/month.ts`): until the 10th it is
  still the previous month. It drives the default page, "Mês atual" and which months count as past. Never use the
  calendar month for those. So from the 26th until the 10th, today belongs to the pay cycle of the month after the
  default one: the calendar says so, and the user moves the month at the top to log it.

## Domain model

- `rumo:expenses` — `Expense[]` (`types/expense.ts`), soft-deleted via `deletedAt`.
  - **Fixed**: repeats every month from `startMonth`. `amounts[month]` = value effective from that month on;
    `overrides[month]` = value for that month only. Rules in `services/schedule.service.ts`.
  - **Installment**: **one record per purchase** (not one per month). `amount` is **each installment**,
    `installments` the count, `startMonth` the month of installment 1. The form asks which installment falls in the
    selected month, so purchases already in progress can be registered; `startMonth` is derived from it.
  - **Single** ("Avulso"): one `amount` that counts only in `startMonth`; it never repeats and has no installments.
  - `endMonth` = last month it counts when stopped early. "Remover" on a row stops from the selected month on
    (full soft delete if that is the first month); "Excluir de todos os meses" is in the edit form.
  - `paidMonths` drives the paid checkmarks and the month ring.
  - Nothing is materialised per month: `getOccurrence(expense, month)` computes it.
- `rumo:income` — `{ hourlyRate, hoursPerDay, daily, hours }` (defaults R$ 24 and 8h).
  - The user types **hours, not money**: two fields, morning and afternoon (`lib/hours.ts` parses them; stored as
    integer **minutes** in `hours[date] = { morning, afternoon }`). `daily[date]` is computed from them with the rate
    at save time and kept, so a rate change never rewrites logged days. Entries from before this have `daily` only;
    keep them readable. Both maps are written together (`saveDay`).
  - `daily[date]` = what was **actually earned** that day (one value per day, never a future day); **0 = didn't work**.
  - A month's salary is the **pay cycle from the 26th of the previous month to the 25th** (`getPayCycle`; days from the
    26th on belong to the next month's salary, `getPayMonth`).
  - **Expected salary ("previsto") is computed, never typed** (`getCycleEarnings`): each logged day counts what was
    logged; each Monday–Friday without an entry counts `hourlyRate × hoursPerDay`; weekends count only when logged. So
    it rises when a day pays more and falls when it pays less. Holidays aren't modelled — mark "Não trabalhei".
  - A past month with no entries has no known salary (`CycleEarnings.isUnknown`): `getBalance` returns `null`, the
    calendar shows no planned values and the accumulated card shows an empty state. Days can still be logged.
  - Once a cycle has closed, unlogged workdays still count as expected; the hero says how many and how much they add,
    and links to the first one.
- **Backup** (`schemas/backup.schema.ts`): `{ app: "rumo", version: 3, expenses, income }`; import replaces
  everything. Versions 1/2 (old app) are rejected. Any new stored key must be added to the backup.
- Months are `"YYYY-MM"` strings (`lib/month.ts`); do month math there, not with `Date`/timezones.
- Money is a `number` in BRL; round with `round2`, format with `formatCurrencyBRL`, parse masked input with
  `parseCurrencyInput` (`components/ui/currency-input.tsx`).

## Charts

Hand-built with HTML/CSS/SVG (no chart library). Designed **for the phone first**:

- **Drag to read** (`use-scrub.ts`): no floating tooltips. A finger dragging over a time chart (or a mouse hovering)
  updates a fixed readout above it, so the finger never covers the numbers. The overlay needs `touch-pan-y` so the page
  still scrolls. The monthly charts are read-only: neither tap nor click changes the page's month. In the daily chart a
  tap selects the day. Never put horizontal scrolling on a chart: all columns fit.
- `month-ring.tsx` (hero): fixed + installments + singles as slices of the income, empty track = surplus; a tick marks where the
  income ends when expenses pass it.
- `payment-trail.tsx`: one block per bill of the month, width = amount, green when paid (confetti when all are).
- `top-expenses-card.tsx`: **only the donut** (`expense-donut.tsx`: 4 slices + expandable "Outros", colours
  `--slice-1..4`, validated in that order and kept apart from the fixed/parcel/good/bad meanings). The user tried a
  treemap, ranked bars and a radar here and chose the donut alone — don't bring the others back.
- `forecast-chart.tsx` (card "próximos meses"): stacked columns + income as a step line, plus a table view. A radar
  was tried here and **rejected by the user** — don't bring it back.
- `installments-card.tsx`: three numbers and one bar per open purchase up to its last month (window 6–24 months,
  independent of the forecast range).
- `savings-card.tsx`: accumulated surplus as an area (green above zero, red below) with each month's surplus in a
  **separate strip with its own scale** below; one scrub layer covers both. A radar was tried here and the user asked
  for this chart back.
- `earnings-calendar.tsx` is both the daily entry and a one-hue intensity view (faint numbers = planned value, dashed
  border = past workday without entry); `accumulated-card.tsx` is one column per
  day of accumulated pay, with grey columns for the days ahead rising to the expected salary, filled by what it already covers (fixed → installments → singles → surplus) with the month's
  expenses as a goal line. That four-colour stack needs its 2px gaps, legend and labelled line (colour-blind separation of
  tomato/green is only in the floor band).

Rules: one y-axis per chart (income shares the money axis). Colour meaning is fixed: `accent` (blue) = fixed, `parcel`
(tomato) = installments, `single` (plum) = one-off expenses, `ink` = income, `good`/`bad` = surplus/shortfall (always with sign, direction or icon too). The
three categorical colours (and the stack with `good`) were validated for colour blindness and contrast in both themes —
revalidate if you change them. Legend
(or a readout that works as one) whenever there are two or more series. Axis/month labels come from `chart-parts.tsx`.

## Layout and visual design

- **Bento grid** modelled on the owner's portfolio (amaral.vercel.app): cards of different sizes that interlock. In
  `dashboard.tsx`, a 12-column grid with a top row (month, calendar, accumulated) and two **independent column
  stacks**; the last card of each stack stretches so the bottoms align. From `xl`, installments and savings share a
  row. On phones the stacks dissolve (`contents`) and `order-*` sets the sequence. Every direct child of a stack needs
  an `order-*` (wrappers too, or they jump to the top). When adding a card, check 1920, 1440, 1100, 390 and 360 px.
- On phones `mobile-dock.tsx` is a fixed bottom bar (Mês · Ganhos · + · Gastos · Futuro) that scrolls to the card ids
  `mes`, `ganhos`, `gastos`, `futuro`; `main` and the toaster leave room for it.
- **First paint on the phone**: only the top row renders at first; the two stacks, the footer and the dock follow right
  after it (`use-after-first-paint.ts`, ~25% lower LCP on a throttled phone). New cards below the top row go inside that
  `showRest` block. JetBrains Mono has `preload: false` on purpose.
- Wide page: `max-w-[1840px]` (`app/layout.tsx`, `header.tsx`).
- **Compact**: card padding 14–16px, body 12–13.5px, hero total 30px, other headline numbers ~21–26px, nothing under
  9.5px. Visual controls may be small, but extend their touch area (see `ToggleCheck`). Inputs stay at 16px on phones
  (smaller makes iOS zoom).
- **Cards are flat**: 1px `border-line`, `rounded-lg`, no shadow. `CardHeader` renders `// título ———` in mono,
  lowercase. Controls use small radii (`rounded-md`), not pills.
- Fonts: Bricolage Grotesque (`font-display`, money via `.money`), Onest (body), JetBrains Mono (card labels).
- Row content follows the **card's** width (container queries in the expense list), not the viewport's. Tapping an
  expense row edits it; the hover edit/remove buttons exist only for mouse (`row-actions.tsx`), so the edit form also
  offers "Remover a partir de <mês>".
- Light gamification: the payment trail and its confetti. Copy is pt-BR, sentence case.
- **Dark mode.** Every colour is a CSS variable in `app/globals.css`, redefined under
  `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and again under `:root[data-theme="dark"]` —
  keep both blocks in sync. Use tokens, never `text-white`/`bg-white`/hex in components; text on `bg-ink` is
  `text-on-ink`. Preference lives in `lib/theme.ts` (`rumo:theme`, not in the backup).
- `text-faint` is only for placeholders/decorative/disabled; informative small text uses `text-muted`.

## Conventions

- Path alias `@/*` → repo root.
- Keep the `actions / services / repositories / types / schemas` split.
- `eslint.config.mjs` enforces: no `any`, no `enum`, no non-null `!`, no `React.FC`, consistent type imports. Fix the
  code, not the rule.
- Validation is zod-first; form schemas (masked strings) are separate from the numeric schemas.
- Reuse `components/ui/*` instead of introducing new primitives.
- `COMMIT.md` describes an earlier version of this project — it doesn't reflect the current codebase.
- The README screenshots (`docs/screenshots/`) use made-up data; never capture real data.
