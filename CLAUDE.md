# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Rumo" (package name `financy`) is a simple personal expense planner: Next.js 16 App Router, React 19, TypeScript,
Tailwind 4. The user is **paid by the hour**: they log what they earned each worked day and watch the month's pay grow,
plus **fixed monthly expenses**, **installment purchases** and **one-off expenses**, and see what this month costs, what the coming months
already have committed, and whether the income covers them. The dashboard is one page (`/`,
`app/_dashboard/`), plus an **email and password login** screen (Supabase Auth, `/login`). All data lives in the
user's account in **Supabase** (Postgres with row level security); only the theme stays in `localStorage`.

> History: earlier versions had Supabase auth (email/password) + Postgres, workspaces/profiles, a salary split between
> two people, spending categories with budgets, a division history, investments, PJ and goals. They were removed on
> purpose to keep the app simple. Supabase came back at the owner's request, written from scratch, and so did email and password
> login (it replaced a Google-only one, so that only Supabase needs setting up) and a much
> smaller take on investments (savings yielding a share of the CDI, `rumo:investments`); the other features
> **stay removed** — don't restore them. Old localStorage keys (`financy:*`) are left
> untouched and unused, and so are the `rumo:*` data keys from before the database (nothing reads or migrates them).

## Commands

```bash
npm run dev      # start dev server
npm run build    # production build
npm run start    # run production build
npm run lint     # ESLint (eslint-config-next core-web-vitals + typescript)
npm test         # vitest (money and month rules in services/)
```

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`); without
them `proxy.ts` throws on every page. In Supabase, run `supabase/schema.sql` and then `supabase/replace-data.sql` in
the SQL Editor, keep the Email provider on and create the user in the dashboard, already confirmed.

## Auth

- Always on: the data needs a session (there used to be an `AUTH_ENABLED` switch).
- `proxy.ts` refreshes the session cookie and redirects: no session → `/login`; session on `/login` → `/`. It checks
  with `getClaims()`, never by just reading the cookie. Its matcher skips `assets/`: public files go there.
- Sign-in: `app/login/sign-in-form.tsx` → `actions/auth.actions.ts` → `services/auth.service.ts`
  (`signInWithPassword`), then a full page load of `/`. **No sign-up or password reset screens**: the account is made
  in the Supabase dashboard, where new sign-ups should be turned off.
- Sign-out: a plain form in the header POSTing to `app/auth/sair/route.ts` (this device only), so the dashboard doesn't
  ship the Supabase client.
- Clients: `lib/supabase/client.ts` (browser, also used by the data layer) and `server.ts` (route handlers).
- The proxy only gates pages. The data is protected by **row level security** per user: the publishable key is public.
  Every new table needs RLS, a policy and a grant to `authenticated` only.
- Don't suggest deleting the user to reset a password: it cascades to all their data.
- The login page covers the root frame (`fixed inset-0`): form on the left over a dot field, `login-showcase.tsx` (from
  `lg`) on the right, following the owner's reference screenshot.

## Architecture

```
Component ("use client")
  → actions/*.actions.ts        plain function (NOT "use server") — zod-parse, call service, return {error}
  → services/*.service.ts       business rules and derived view models (pure where possible)
  → repositories/*.repository.ts  read from the in-memory copy, write through it
      → repositories/database.ts    the Supabase queries; rows.ts maps rows ↔ types and zod-validates them
      → lib/data/store.ts           the in-memory copy and the write queue
```

- **Reading**: everything is loaded once into `dataStore` (`repositories/data-store.ts`), in pages (the API caps rows per
  request), and `use-stored-data.ts` reads it with `useSyncExternalStore`, so services read **synchronously**. It loads
  again when the tab becomes visible (changes from another device).
- **Writing** is async and **optimistic**: `dataStore.write(change, persist)` shows `change` at once and runs `persist`
  in a queue, in order. `change` must be pure (it is replayed on the confirmed copy). If a write fails, the screen goes
  back to what the database confirmed. A component may unmount before the answer, so report those errors with a toast.
  Actions and write services return promises.
- **Nothing is written without loaded data**, and **invalid rows throw** instead of falling back to empty. The
  dashboard then shows an error card with "Tentar de novo".
- `dashboard.tsx` derives everything (month summary, forecast, balances, timeline, insights) in one `useMemo` and
  passes it down; cards don't read storage. The cards are wrapped in `memo` there, so picking a day or opening the
  panel only redraws what changed: a card gets everything by props (no clock or storage reads while rendering), and
  what it gets must be stable (`data`, `useCallback`; no inline objects or functions).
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

The database is `supabase/schema.sql`: `expenses`, `work_days` (one row per logged day), `user_settings` (hourly rate,
hours per day, CDI) and `investments`; months stay `"YYYY-MM"` text and the monthly maps are `jsonb`. The SQL files are
run by hand, so a change to a stored shape needs a new script for the existing database, besides the zod rules, the
types, `rows.ts` and `replace_data` (`supabase/replace-data.sql`). The names below (`rumo:expenses`, `rumo:income`,
`rumo:investments`) are the app's shapes, as they appear in the backup file.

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
  - Once a cycle has closed, unlogged workdays still count as expected; the calendar card says how many and how much they
    add, and links to the first one.
  - `CycleEarnings.openDays` (every unlogged workday of the cycle) is the count shown as "sem lançamento";
    `pendingDays` is the part already past. Don't present `pendingDays` as all that counts in the forecast.
  - "Dia normal (8h)" in the day form logs `hoursPerDay`, split between morning and afternoon. Only on days without
    hours.
- `rumo:investments` — `{ cdiRate, cdiPercent, items }` (defaults 13.65% a year and 115%). One rate for all items.
  - An item is `{ id, name, balances }`; `balances[month]` = what there was at the start of that month, effective until
    the next informed value. Editing the value in a month writes that key only if it differs from the estimate, so
    earlier months don't change. Deleting removes the item from every month (with undo).
  - Everything else is **estimated, never stored** (`services/investment.service.ts`): 252 business days a year, 21 a
    month; the percentage applies to the daily rate. The CDI is typed by hand (rate sheet), not fetched, and a new rate
    recalculates every month.
  - Net values use the regressive income tax table, counted from the item's first month; IOF is ignored. They are not
    part of income, balances or "Quanto dá pra juntar".
  - Cards: `investments-card.tsx` ("Guardado") and `yield-card.tsx` ("Rendimento": 12 months from the selected one,
    columns of the yield added up so far — balances from zero would all look alike).
- **Backup** (`schemas/backup.schema.ts`): `{ app: "rumo", version: 3, expenses, income, investments }`; import calls
  the `replace_data` database function, which replaces everything **in one transaction**, except that a file without
  `investments` (older v3) keeps the current ones. Never replace data with separate requests. Versions 1/2 (old app)
  are rejected. Any new stored data must be added to the backup and to that function. Backup files and SQL made from
  them hold real data: never commit them.
- Months are `"YYYY-MM"` strings (`lib/month.ts`); do month math there, not with `Date`/timezones.
- Money is a `number` in BRL; round with `round2`, format with `formatCurrencyBRL`, parse masked input with
  `parseCurrencyInput` (`components/ui/currency-input.tsx`).

## Charts

Hand-built with HTML/CSS/SVG (no chart library). Designed **for the phone first**:

- **Drag to read** (`use-scrub.ts`): no floating tooltips. A finger dragging over a time chart (or a mouse hovering)
  updates a fixed readout above it, so the finger never covers the numbers. The overlay needs `touch-pan-y` so the page
  still scrolls. The monthly charts are read-only: neither tap nor click changes the page's month. In the daily chart a
  tap selects the day. Never put horizontal scrolling on a chart: all columns fit.
- `month-ruler.tsx` (hero): "a régua do mês", one bar split into fixed + installments + singles + surplus; a tick marks
  where the income ends when expenses pass it, and what passes it is hatched amber (`.hatch-over`, also in the forecast
  columns and both legends). Segment names only use the part before the tick. Under it, on the **same scale**, `IncomeTrack` shows earned, still
  expected and the plan.
- `payment-trail.tsx` (bottom of the expenses card): one block per bill of the month, wider for bigger amounts on top of
  a 16px base (so small bills don't become dots), lime when paid (confetti when all are).
- `top-expenses-card.tsx`: a single segmented bar plus its legend list (`expense-breakdown.tsx`: 4 slices + expandable
  "Outros", colours `--slice-1..4`, validated in that order and kept apart from the fixed/parcel/good/bad meanings). It
  replaced the donut in the owner's redesign; a treemap, ranked bars and a radar were rejected before.
- `forecast-chart.tsx` (card "Próximos meses"): one column per month (fixed, installments, singles, surplus); its
  top is the income. Only when expenses exceed it the column passes a tick (wider than the column) that marks the income,
  hatched above it; the income line key only shows when some column has it. No y-axis: the surplus is written over each column
  when the card is wide enough (the readout always has it). Plus a table view. A radar was **rejected by the user** —
  don't bring it back. The design prototype let a column change the month; that was **not** adopted.
- `installments-card.tsx`: three numbers and one bar per open purchase up to its last month (window 6–24 months,
  independent of the forecast range).
- `savings-card.tsx`: accumulated surplus as an area (lime above zero, amber below) with each month's surplus in a
  **separate strip with its own scale** below; one scrub layer covers both. A radar was tried here and the user asked
  for this chart back.
- `earnings-calendar.tsx` is both the daily entry and a view of the cycle (fill height = the day's amount, full from a
  normal day up, then in its own green, `--cell-full`, with `text-on-lime` — the owner's choice; faint numbers = planned value, dashed border = workday without entry; amber with a dot when that day has already passed). `accumulated-card.tsx` ("Salário") draws two areas,
  earned and expected, over horizontal bands for what the salary covers (fixed → installments → singles) with the
  month's expenses as a goal line.

Rules: one y-axis per chart (income shares the money axis). Colour meaning is fixed: `accent` (dark green) = fixed,
`parcel` (mid green) = installments, `single` (periwinkle) = one-off expenses, `ink` = income. Surplus/shortfall (always
with sign, direction or icon too) uses `good` for **text**, `surplus` for strokes, `lime` for fills (text on lime is
`text-on-lime`) and `bad` (amber) for shortfall. The greens are the owner's design and are **close on purpose**: the
`dataviz` validator flags dark-theme parcel/surplus and the two palest slices as hard to tell apart, and lime and mid
green as low contrast on white. So colour never carries meaning alone here: keep the 2px gaps between stacked fills,
written values and a legend (or a readout that works as one) whenever there are two or more series. `single` is not in
the design (it has no one-off expenses); it was chosen to stand apart from the greens. Revalidate if you change them.
Axis/month labels come from `chart-parts.tsx` (a year only goes under a named month, never touching the previous one).

## Layout and visual design

- The look follows the owner's design file (`Rumo.html`, green version): white or near-black green surfaces inside a
  rounded page frame (`shell`, hidden on phones), a lime accent for primary actions, large rounded cards, pill
  controls, big tight numbers. The design defaults to light; the app keeps following the system plus the theme button.
- **Grid**: in `dashboard.tsx`, 12 columns: the hero and `stats-strip.tsx` (earned, days, average, plan, open days — hidden
  when the cycle is unknown) across, calendar (5) + salary (7), then two **independent column
  stacks** (5 + 7); the last card of each stack stretches so the bottoms align. From `xl`, installments and savings
  share a row. A last row, below the stacks, has "Guardado" (5) + "Rendimento" (7); with nothing saved, "Guardado"
  spans it alone. On phones the stacks dissolve (`contents`) and `order-*` sets the sequence. Every direct child of a
  stack needs an `order-*` (wrappers too, or they jump to the top). When adding a card, check 1920, 1440, 1100, 390 and
  360 px.
- The header is rendered by the dashboard (it holds "Novo gasto"), and by the Suspense fallback in `app/page.tsx`.
- New expense, edit expense and hourly rate open in a side panel (`components/ui/sheet.tsx`, full width on phones). It
  is not a modal `<dialog>` on purpose: that would cover the toasts.
- On phones `mobile-dock.tsx` is a fixed bottom bar (Mês · Ganhos · + · Gastos · Futuro) that scrolls to the card ids
  `mes`, `ganhos`, `gastos`, `futuro`; `main` and the toaster leave room for it. It uses `.glass` (iOS-style
  translucent blur, `--glass-*` tokens; solid with reduced transparency or without `backdrop-filter`) — the owner asked
  for it.
- **First paint on the phone**: only the hero, stats, calendar and salary render at first; the two stacks, the footer and the dock follow right
  after it (`use-after-first-paint.ts`, ~25% lower LCP on a throttled phone). New cards below the top row go inside that
  `showRest` block.
- Wide page: `max-w-[1600px]`, and at most 94% of the window from `lg` (`app/layout.tsx`). The design file is narrower;
  the owner asked to use more of the sides by widening the cards only, and then found 1840px too wide.
- **Sizes**: card padding 20px on phones to 28px (hero up to 52px), radius 24px, card title 15px, body 13–15px,
  headline numbers 23–68px, nothing under 10px. Buttons are 44px pills; visual controls may be smaller, but extend
  their touch area (see `ToggleCheck`). Inputs stay at 16px (smaller makes iOS zoom).
- **Cards are flat**: 1px `border-line`, no shadow. `CardHeader` is an icon + muted title with an optional `aside`
  ("de novembro") and actions.
- Font: **Geist** only. `.display` for big numbers and titles, `.money` for amounts in rows, `.eyebrow` for small
  uppercase labels. Headline amounts use `components/ui/big-money.tsx` (small "R$" and cents).
- Row content follows the **card's** width (container queries in the expense list), not the viewport's. Tapping an
  expense row edits it; the hover edit/remove buttons exist only for mouse on a card at least 28rem wide
  (`row-actions.tsx`), so the edit form also offers "Remover a partir de <mês>".
- Light gamification: the payment trail and its confetti. Copy is pt-BR, sentence case.
- **Dark mode.** Every colour is a CSS variable in `app/globals.css`, redefined under
  `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and again under `:root[data-theme="dark"]` —
  keep both blocks in sync. Use tokens, never `text-white`/`bg-white`/hex in components; text on `bg-ink` is
  `text-on-ink`. Preference lives in `lib/theme.ts` (`rumo:theme`, not in the backup).
- `text-faint` still passes 4.5:1, so it may carry secondary information (notes, axis labels); body text uses
  `text-muted`.

## Conventions

- Path alias `@/*` → repo root.
- Keep the `actions / services / repositories / types / schemas` split.
- `eslint.config.mjs` enforces: no `any`, no `enum`, no non-null `!`, no `React.FC`, consistent type imports. Fix the
  code, not the rule.
- Validation is zod-first; form schemas (masked strings) are separate from the numeric schemas.
- Reuse `components/ui/*` instead of introducing new primitives.
- `COMMIT.md` describes an earlier version of this project — it doesn't reflect the current codebase.
- The README screenshots (`docs/screenshots/`) use made-up data; never capture real data.
