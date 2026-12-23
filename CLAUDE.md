# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

"Rumo" (package name `financy`) is a simple personal expense planner: Next.js 16 App Router, React 19, TypeScript,
Tailwind 4. The user is **paid by the hour**: they log what they earned each worked day and watch the month's pay grow,
plus **fixed monthly expenses**, **installment purchases** and **one-off expenses**, and see what this month costs, what the coming months
already have committed, and whether the income covers them. The dashboard is one page (`/home`,
`app/_dashboard/`; it was `/` until 2026-12-19), investments have their own (`/investments`, `app/investments/`, owner's request: savings at a
share of the CDI plus stocks, FIIs, ETFs and Tesouro Direto, with quotes and dividends from **brapi.dev**), a **workout** page (`/workout`, `app/workout/`, owner's request: the
sessions, loads and body measures of their old standalone "Treino" app), plus an
**email and password login** screen (Supabase Auth, `/login`), where the user picks **Pessoal** (the pages above) or
**Casa** (only the shared household page, `/house`, `app/house/`, owner's request, 2026-12-16). `/` is a public
**landing page** (see "Landing page" below). All data lives in the
user's account in **Supabase** (Postgres with row level security); only the theme stays in `localStorage`.

> History: earlier versions had Supabase auth (email/password) + Postgres, workspaces/profiles, a salary split between
> two people, spending categories with budgets, a division history, investments, PJ and goals. They were removed on
> purpose to keep the app simple. Supabase came back at the owner's request, written from scratch, and so did email and password
> login (it replaced a Google-only one, so that only Supabase needs setting up) and a much
> smaller take on investments (savings yielding a share of the CDI, `rumo:investments`); the other features
> **stay removed** — don't restore them. Old localStorage keys (`financy:*`) are left
> untouched and unused, and so are the `rumo:*` data keys from before the database (nothing reads or migrates them).
> The **house split between two people with card categories and goals** came back at the owner's explicit request
> (2026-12-16), only inside `/house`; the personal pages still don't have them.

## Commands

```bash
npm run dev      # start dev server
npm run build    # production build
npm run start    # run production build
npm run lint     # ESLint (eslint-config-next core-web-vitals + typescript)
npm test         # vitest (money and month rules in services/)
```

`.env.local` needs `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (see `.env.example`); without
them `proxy.ts` throws on every page. `BRAPI_API_KEY` (server only, never `NEXT_PUBLIC_`) is the brapi.dev key; without
it only PETR4, VALE3, MGLU3 and ITUB4 are quoted. Run `supabase/add-brapi-budget.sql` too (new and existing databases):
without it brapi is never called. `OPENAI_API_KEY` (server only) turns on "Análise com IA" in Configurações, and
`supabase/add-ai-budget.sql` must run too (new and existing databases): without the daily counter the route refuses
(503). The same key and daily counter serve "Escanear nota" on `/house` (the receipt photo), which has its own optional `OPENAI_RECEIPT_MODEL` (default `gpt-6.1-terra`). `OPENAI_MODEL`, `OPENAI_REASONING_EFFORT` and `OPENAI_DAILY_ANALYSES` are optional (see `.env.example`); set
them in Vercel as well. In Supabase, run `supabase/schema.sql` and then
`supabase/replace-data.sql` in the SQL Editor (then `supabase/add-app-data.sql`, below), keep the Email provider on and create the user in the dashboard, already
confirmed. A database created before crypto needs `supabase/add-crypto.sql`, and one created before international assets needs
`supabase/add-international.sql` (each widens the `asset_class` check) **before** the new version is used to add one. A database created before the international kind (stock/ETF/BDR) needs `supabase/add-international-kind.sql` **before** the new version opens (without the column the assets don't load or save), and then `replace-data.sql` again. A database created before the assets needs `supabase/add-assets.sql` and then `replace-data.sql` again:
without the table the data doesn't load. The same goes for the workout tables: a database created before them needs
`supabase/add-workout.sql` **before** the new version opens, and then `replace-data.sql` again. A database created before the buy suggestions needs `supabase/add-suggestions.sql` **before** the new version opens (without the table the data doesn't load), and then `replace-data.sql` again. A database created before the house page needs `supabase/add-house.sql` **before** the new version opens (without the tables no account loads its data), and then `replace-data.sql` again. A database created before the receipts needs `supabase/add-house-receipts.sql` **before** the new version opens (without the table the house data doesn't load), and then `replace-data.sql` again. A database created before the receipt photos needs `supabase/add-receipt-photos.sql` (the access key becomes optional; safe to repeat) before a note without a key is saved. `supabase/add-app-data.sql` (new and existing databases, after every other script; safe to repeat) creates `get_app_data`, which loads the whole account in one request; without it the app still works, with one request per table (13), so run it again whenever a table or a loaded column changes. A database created before the salary cycle settings needs `supabase/add-pay-cycle.sql` **before** the new version opens (without the column the data doesn't load), and then `replace-data.sql` and `add-app-data.sql` again. `supabase/merge-elevlat-history.sql` (run once, safe to repeat) folds the Monday lateral raise history (`cp-elevlat`) into `pu-elevlat`; until it runs, those old records are only hidden, not lost. `supabase/clear-before-december.sql` is a one-off clean-up (hours up to 25/11,
old expenses) for starting fresh in December 2026; it destroys data, so back up first.

## Auth

- Always on: the data needs a session (there used to be an `AUTH_ENABLED` switch).
- `proxy.ts` refreshes the session cookie and redirects: no session → `/login`; session on `/login` or on `/` (the landing page, `LANDING_PATH`) → the mode's home
  (`HOME_BY_MODE`: `/home` or `/house`; owner's request, 2026-12-19: a signed-in user never sees the landing page).
  Without a Supabase session cookie (`sb-…-auth-token`) the landing page opens without asking Supabase; that cookie only
  saves the call, it never decides. It checks
  with `getClaims()`, never by just reading the cookie. Its matcher skips `assets/` (public files go there) and `api/` (each route checks the session and refreshes the cookie itself; going through the proxy too checked the token twice per call).
- Sign-in: `app/login/sign-in-form.tsx` → `actions/auth.actions.ts` → `services/auth.service.ts`
  (`signInWithPassword`), then a full page load of the mode's home (`/home` or `/house`). **No sign-up or password reset screens**: the account is made
  in the Supabase dashboard, where new sign-ups should be turned off.
- **Pessoal or Casa** (`lib/app-mode.ts`): the login has a segmented control; the choice goes in the `rumo-mode` cookie
  and `proxy.ts` keeps each mode on its own pages. It only hides screens, **it protects nothing**: the house is meant to
  be a **separate account** (created in the Supabase dashboard) used by both people, so RLS keeps the owner's personal
  data away from it. On `/house` the header has no page menu or dock, the add button reads "Nova compra", and
  Configurações shows only the house settings and the backup.
- Sign-out: `signOut()` (`components/layout/account-menu.tsx`) asks with `confirmAction()` and then POSTs to
  `app/auth/sign-out/route.ts` (this device only), so the dashboard doesn't ship the Supabase client. The header's last
  button, at every width, is the **account menu** (`AccountMenu`: Configurações, Sair). The **theme button sits outside it**, a round
  `ThemeToggle` right before it (owner's request, 2026-12-20; it fits in 360px because the page links are in the dock
  on phones). `/login` and the landing page `/` draw the same `ThemeToggle` alone.
- **Configurações** (owner's request, 2026-12-05): the one place for what the user adjusts, in a side panel opened from
  the account menu (`app/_settings/`, lazy). It holds the hourly rate and hours per day (`work-settings-form.tsx`), the
  salary cycle dates (`pay-cycle-settings.tsx`, below), the
  CDI rate and percentage (`yield-settings-form.tsx`) and "Seus dados" (`data-section.tsx`: download/import the backup,
  export the investments, copy the workout log, import the old Treino app's file). Those forms take `embedded` (no autofocus, no "Cancelar")
  and save without closing the panel. **These controls exist only there**: don't put a button for them back on a page.
  New settings go in `settings-panel.tsx`.
  - **Investment export** (owner's request, 2026-12-08; `investments-export.tsx`, `investment-export.service.ts`,
    `lib/csv.ts`): two CSV files for spreadsheets (`;`, decimal comma, BOM), export only, no import. "Exportar posição":
    open positions plus the savings of the calendar month (estimated). It asks `/api/quotes` with the same URL as
    `/investments` (`app/investments/market-urls.ts`), so the cache is shared; without a quote the typed or average
    price is used, "Origem do preço" says which, and at average price the result is left empty. "Exportar operações":
    every buy and sell, sold-out assets included. Dividends and the savings' informed values are only in the backup.
  - **Analysis prompt** (owner's request, 2026-12-09; `investment-analysis.service.ts`, fixed text in
    `lib/analysis/investment-prompt.ts`): "Exportar para IA" downloads a `.md` and "Copiar prompt" puts the same text
    on the clipboard. It is the prompt (senior-investor role, what to ask, answer format) around today's data: profile
    (variable income, fixed expenses, months the reserve covers), the owner's limits and where each stands, positions
    with the share of net worth and price origin, savings, 12 months of dividends and contributions, every operation,
    and what the data can't tell. Quotes and dividends come from the same URLs as `/investments` (`market-urls.ts`), so
    nothing extra is spent on brapi. Pure text, nothing stored; it carries no name, email or hourly rate. The
    **objective is fixed**: accumulate wealth and retire (`INVESTOR_GOAL`, owner's request, 2026-12-10); horizon and
    loss tolerance are a line the owner fills in the file before sending. The prompt's asks and the limits
    live in that fixed text file: change them there, not in the service. That block is now "Prompt para outra IA".
    **Money for new contributions** (owner's request, 2026-12-10): the prompt's "Dinheiro disponível para novos
    aportes" is the calendar month's `getSurplusPlan` (the "O que fazer com a sobra" card, computed as `dashboard.tsx`
    does, in `analysis-prompt.ts`): its **reserve** and **invest** slices are what there is to contribute, the other
    slices are not; the contribution plan task uses that amount (and repeats it for the next months). Without a known
    salary it asks for a plan in percentages; with no surplus it says there is no new money. Bucket names are
    `SURPLUS_BUCKET_LABELS` (`surplus.service.ts`), shared with the card.
  - **Análise com IA** (owner's request, 2026-12-10; its own section in Configurações, `ai-analysis.tsx`): the same
    prompt (`app/_settings/analysis-prompt.ts`, shared with the export), plus an optional "Horizonte e tolerância a perdas"
    field that fills that line (`horizon`, not stored), is POSTed to `app/api/analysis/route.ts`, which checks the session,
    zod-parses it (`schemas/analysis.schema.ts`), counts it in the daily limit (`consume_ai_request`,
    `supabase/add-ai-budget.sql`, 5 a day by default; nothing goes out if it can't be counted) and calls the **OpenAI
    Responses API** (`lib/openai/analysis.ts`, `server-only`, official `openai` SDK, `store: false`, model
    `gpt-6.2-sol` by default, reasoning effort medium). `IN_APP_INSTRUCTIONS` (in `investment-prompt.ts`) adjusts the
    prompt for a single answer: no questions, no internet, simple Markdown. The answer streams back as NDJSON
    (`AnalysisStreamEvent`) and is drawn by `components/ui/markdown.tsx` (`lib/markdown.ts`: headings, lists, tables,
    bold; text only, never HTML). **It is not stored**: closing the window drops it; "Copiar resposta" and "Baixar .md"
    keep it. "Parar" (or closing) aborts the request, and the server aborts the generation. `ai_usage` is not in the backup.
- Clients: `lib/supabase/client.ts` (browser, also used by the data layer) and `server.ts` (route handlers).
- The proxy only gates pages. The data is protected by **row level security** per user: the publishable key is public.
  Every new table needs RLS, a policy and a grant to `authenticated` only.
- Don't suggest deleting the user to reset a password: it cascades to all their data.
- The sign-in form has a show/hide button and a Caps Lock warning on the password (`password-field.tsx`). Wrong
  credentials mark both fields and put the cursor back in the password, selected; no connection has its own message.
- The login page covers the root frame (`fixed inset-0`): form on the left over a dot field, `login-showcase.tsx` (from
  `lg`) on the right, following the owner's reference screenshot. The showcase is the compass inside rings with one pill
  per thing the app follows (`TAGS`: hours, fixed, installments, one-off, surplus, investments, price ceiling, workout,
  receipts, house, AI analysis; updated 2026-12-19 at the owner's request, keeping the same look); their positions leave
  the compass free at 1024 × 768, so check that size when adding one. Top left, "Início" goes back to the landing page,
  beside the theme button (corners apart on phones).

## Architecture

```
Component ("use client")
  → actions/*.actions.ts        plain function (NOT "use server") — zod-parse, call service, return {error}
  → services/*.service.ts       business rules and derived view models (pure where possible)
  → repositories/*.repository.ts  read from the in-memory copy, write through it
      → repositories/database.ts    the Supabase queries; rows.ts maps rows ↔ types and zod-validates them
      → lib/data/store.ts           the in-memory copy and the write queue
```

- **Reading**: everything is loaded once into `dataStore` (`repositories/data-store.ts`) by **one** request, the
  `get_app_data` function (`supabase/add-app-data.sql`: one `jsonb` with every list, already ordered, only the columns
  `rows.ts` reads). Its columns and orders are the same as `TABLE_QUERIES` in `database.ts`, the fallback used while the
  function doesn't exist (`PGRST202`: one paged request per table); change both together. `use-stored-data.ts` reads it
  with `useSyncExternalStore`, so services read **synchronously**. Changing pages does **not** load again
  (`ensureLoaded`: every write already goes through the copy); it loads again when the tab becomes visible, if the last
  load is older than 30 s (`refreshIfStale`, changes from another device).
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
- The selected month is `?month=2026-11` (`use-selected-month.ts`). **The month selector at the top of the page (the
  `month-heading.tsx` title row on the dashboard, the hero on `/investments`) is the only place
  that changes it, and every card follows it** (owner's request): calendar and accumulated show that month's pay
  cycle; forecast, installment insights and timeline start at it. Don't add arrows, "open month" buttons or
  clickable months elsewhere. A floating copy of the month (`sticky-month.tsx`, 2026-12-05) existed until 2026-12-09 and
  was **replaced at the owner's request by a floating page menu** (below): don't bring it back. `/investments` has its own hero with the same selector (`month-switcher.tsx`), and
  the header's page links (`components/layout/page-nav.tsx`, icons only below `md`) carry `?month` across.
  On phones (below `sm`) the selector is centred on the screen, at most 20rem wide (owner's request, 2026-12-08); from
  `sm` up it stays on the left.
- **Bills are paid on the 10th of the following month** (credit card due date; `getDueDate`), but the app's "current
  month" is the **calendar month**: `currentMonthKey(today)` (`lib/month.ts`). It drives the default page, "Mês atual"
  and which months count as past. (Until 2026-12-04 it stayed on the previous month until the 10th; the owner asked
  for the calendar month when starting to use the app for real in December.) After the cycle closes (the 25th by default), today belongs to the
  pay cycle of the month after the current one: the calendar says so, and the user moves the month at the top to log it.

## Domain model

The database is `supabase/schema.sql`: `expenses`, `work_days` (one row per logged day), `user_settings` (hourly rate,
hours per day, CDI) and `investments`, plus `assets` (one row per ticker or bond); months stay `"YYYY-MM"` text and the monthly maps are `jsonb`. The SQL files are
run by hand, so a change to a stored shape needs a new script for the existing database, besides the zod rules, the
types, `rows.ts` and `replace_data` (`supabase/replace-data.sql`). The names below (`rumo:expenses`, `rumo:income`,
`rumo:investments`, `assets`) are the app's shapes, as they appear in the backup file.

- `rumo:expenses` — `Expense[]` (`types/expense.ts`), soft-deleted via `deletedAt`.
  - **Fixed**: repeats every month from `startMonth`. `amounts[month]` = value effective from that month on;
    `overrides[month]` = value for that month only. Rules in `services/schedule.service.ts`.
  - **Installment**: **one record per purchase** (not one per month). `amount` is **each installment**,
    `installments` the count, `startMonth` the month of installment 1. The form asks which installment falls in the
    selected month, so purchases already in progress can be registered; `startMonth` is derived from it.
    The form's amount field is the **whole purchase** (owner's request): each installment is that total ÷ the
    number of installments, rounded to cents (`getInstallmentAmount` in `expense-form.tsx`), and editing shows
    `amount × installments` again. Only the per-installment `amount` is stored, so a total that doesn't divide evenly
    comes back some cents off (R$ 1.000 in 3× → R$ 999,99); the preview says what the installments add up to. Keeping the
    typed total needs a new column (the table's check forbids `amounts`/`overrides` on installments).
  - **Single** ("Avulso"): one `amount` that counts only in `startMonth`; it never repeats and has no installments.
  - `endMonth` = last month it counts when stopped early. "Remover" on a row stops from the selected month on
    (full soft delete if that is the first month); "Excluir de todos os meses" is in the edit form.
  - `paidMonths` drives the paid checkmarks and the month ring.
  - Nothing is materialised per month: `getOccurrence(expense, month)` computes it.
- `rumo:income` — `{ hourlyRate, hoursPerDay, daily, hours, payCycle }` (defaults R$ 24 and 8h).
  - The user types **hours, not money**: two fields, morning and afternoon (`lib/hours.ts` parses them; stored as
    integer **minutes** in `hours[date] = { morning, afternoon }`). `daily[date]` is computed from them with the rate
    at save time and kept, so a rate change never rewrites logged days. Entries from before this have `daily` only;
    keep them readable. Both maps are written together (`saveDay`).
  - `daily[date]` = what was **actually earned** that day (one value per day, never a future day); **0 = didn't work**.
  - A month's salary is the **pay cycle that closes in that month**, by default from the 26th of the previous month to
    the 25th (`services/pay-cycle.service.ts`: `getPayCycle`, `getPayMonth`, tested; days after the close belong to the
    next month's salary). **The dates are adjustable** (owner's request, 2026-12-23; Configurações → "Ciclo do salário"):
    `payCycle.closingDays[month]` = closing day from that month on (31 = last day; saving one removes later changes) and
    `payCycle.ends[month]` = one cycle's own closing date. Only closing dates are stored: a cycle starts the day after the
    previous one closes, so no day is left out or counted twice, and editing a start moves the previous cycle's end. A
    cycle **closes inside its own month** (schema rule; it keeps the cycles in order). Changing dates regroups logged days,
    never their values. Stored in `user_settings.pay_cycle`; a backup without it keeps the current one. It doesn't touch
    the house card invoice.
  - **Expected salary ("previsto") is computed, never typed** (`getCycleEarnings`): each logged day counts what was
    logged; each Monday–Friday without an entry counts `hourlyRate × hoursPerDay`; weekends and national holidays count only when logged. So
    it rises when a day pays more and falls when it pays less.
  - **Holidays are not workdays** (owner's request, 2026-12-22; `lib/holidays.ts`, computed, never stored): a
    Monday–Friday national holiday is treated like a weekend (`planned` 0: out of the plan, the forecast, the open days,
    the recovery and the "dias úteis" counts; hours logged on it are extra). The calendar cell says "folga" and the
    legend names the holiday. Fixed dates plus Good Friday; Carnival and Corpus Christi (optional days off), state and
    city holidays are not in the list.
  - A past month with no entries has no known salary (`CycleEarnings.isUnknown`): `getBalance` returns `null`, the
    calendar shows no planned values and the accumulated card shows an empty state. Days can still be logged.
  - Once a cycle has closed, unlogged workdays still count as expected; the calendar card says how many and how much they
    add, and links to the first one.
  - `CycleEarnings.openDays` (every unlogged workday of the cycle) is the count shown as "sem lançamento";
    `pendingDays` is the part already past. Don't present `pendingDays` as all that counts in the forecast.
  - "Dia normal (8h)" in the day form logs `hoursPerDay`, split between morning and afternoon. It was **always shown**
    (owner's request, 2026-12-08); since 2026-12-15 it only shows on days other than today (see the timer below). On a
    day that already has an entry it asks before replacing it, and it is disabled when the day already is a normal day.
  - **Work timer** (owner's request, 2026-12-15; `work-timer.tsx`, `use-work-timer.ts`, `services/work-timer.service.ts`,
    `lib/work-timer-storage.ts`): in "Lançar hoje", **on today only**, it takes the place of the "Dia normal" button:
    clock, bar toward the period's goal (half of `hoursPerDay`: 4h by default; the bar stops at full but **the clock keeps counting** past it, owner's request 2026-12-15, and the text adds the extra time) and two fields,
    **no start button** (owner's request, 2026-12-15): "Comecei às" (the time the person began; the clock counts from it
    to the wall clock) and "Parei às". Confirming the stop time (blur or Enter, which doesn't submit the day) moves
    stop − start to Manhã, clears the start and zeroes the clock; the next round goes to Tarde. Under the clock a **money counter** (owner's
    request, 2026-12-15; `getElapsedValue`: elapsed time × today's hourly rate, in lime) shows what the counted time has
    earned so far; it keeps going past the goal like the clock. With both filled it
    would replace the afternoon, so it asks first. A stop not after the start is refused. **The afternoon continues from the morning** (owner's
    request, 2026-12-17; `getDayElapsedMs`): in the afternoon round the clock, the money counter and the tab title start
    at the morning's hours and the bar's goal is the whole day; a complete day with the clock stopped shows zero; what goes
    to Tarde is still only that round (and the calendar fill adds only it over the morning). It **never saves the day by
    itself**: the usual "Salvar horas" does. Time comes from the clock (`now − start`), not from ticks; no overnight
    shifts. The state is the **one exception to "localStorage only keeps the theme"**: `rumo:work-timer` (just the
    start time, zod-checked, other days' values are ignored, not in the backup), so reloading mid-shift doesn't lose it.
    **Today's cell in "Ganhos por dia"** (owner's request, 2026-12-16; `live-today-fill.tsx`) fills as the clock counts: the timer's value is stacked over what is already logged and the cell's number follows; only that child redraws each second; nothing is saved until "Salvar horas". **Hours not yet saved also fill it** (owner's request, 2026-12-16): what is in the Manhã/Tarde fields (typed, or put there by stopping the timer) is published by `earning-form.tsx` through `draft-hours.ts` (a tiny external store, not persisted) and `earnings-calendar.tsx` treats it as today's logged amount for that cell (fill, number, border, text colour and `aria-label`), only when it differs from what is saved and the form is on today; the legend, "N de M lançados" and recovery still use what is saved. The hero's big number and the "Salário do ciclo" chart **do not follow the clock or the draft** any more (owner's request, 2026-12-16: `LiveBigMoney` and `withLiveTime` were removed; don't bring them back); they show only what is saved.
    While it counts, the clock is also the **tab's title** ("02:15:07 · Manhã", `useTimerTabTitle`); stopping or leaving
    the page puts the previous title back (only if nobody changed it meanwhile). A hidden tab may update it less often
    (browsers throttle timers there), but the value is always taken from the clock.
- `rumo:investments` — `{ cdiRate, cdiPercent, items }` (defaults 13.65% a year and 115%). One rate for all items.
  - An item is `{ id, name, balances }`; `balances[month]` = what there was at the start of that month, effective until
    the next informed value. Editing the value in a month writes that key only if it differs from the estimate, so
    earlier months don't change. Deleting removes the item from every month (with undo).
  - Everything else is **estimated, never stored** (`services/investment.service.ts`): 252 business days a year, 21 a
    month; the percentage applies to the daily rate. The CDI is typed by hand (rate sheet), not fetched, and a new rate
    recalculates every month.
  - Net values use the regressive income tax table, counted from the item's first month; IOF is ignored. They are not
    part of income, balances or what "Próximos meses" says can be saved.
  - **The savings are the "Reserva de emergência" class of the "Ativos" card** (owner's request, 2026-12-07; there is no
    "Guardado" card any more): `reserve-group.tsx` lists the items of the **calendar month** (like the rest of "Ativos",
    which is "hoje") with their monthly yield, and a tap opens the edit form. A new value is added from "Novo ativo",
    category **Reserva** (`asset-form.tsx` swaps its fields for `investment-form.tsx`, starting in the calendar month).
    It is still `rumo:investments`, not a row in `assets`: no ticker, no operations, no quote.
  - The "Reserva em 12 meses" card was **removed** (owner's request, 2026-12-09: a projection with no new deposits and a hand-typed CDI
    decides little). Its one number is now a line in the reserve band of "Ativos": what the savings should yield in the
    next 12 months from the calendar month (gross and after income tax, `getProjection`). The rate is edited in
    Configurações. Don't bring the card back.
- `assets` — `Asset[]` (`types/asset.ts`): `{ assetClass: stock | fii | etf | treasury | crypto | international, ticker, operations,
  manualPrice, manualDividends }`. For Tesouro, `ticker` is the bond's name; for crypto (owner's request, 2026-12-07) it is
  the coin's symbol (BTC, `CRYPTO_PATTERN`), quantities may be fractions and the price is in BRL per unit. `international`
  (owner's request, 2026-12-07: ETFs, stocks and BDRs abroad, needed for the 10% floor below) takes the exchange's code
  (VOO, AAPL, BRK.B; `INTERNATIONAL_PATTERN`); its price is typed in BRL, already converted. `internationalKind` (`stock | etf | bdr`, owner's request 2026-12-07) is a
  label only, set in a select under "Exterior" in the add form and shown as "Internacionais · ETF" in the asset's panel;
  the class, the cards' grouping and the limits don't use it (null on older ones, and on every other class). The add form
  keeps "ETF" as a category for B3 ETFs (quoted by brapi, grouped as "ETFs"); a foreign ETF goes in "Exterior" with
  kind ETF (typed price). Both count as international in the limits. The ticker rule of each
  class is `getTickerRule` in `schemas/asset.schema.ts`.
  - `operations` are dated buys and sells. Position, average price (a sale removes cost at the average) and the
    quantity on any date are computed (`services/asset.service.ts`); selling more than held on that date is refused.
    Splits aren't modelled.
  - Price: brapi quote → `manualPrice` → average price ("sem preço atual", no gain shown). Tesouro, crypto and international are never quoted (`isManualClass`: no brapi call, no dividends; the price is typed).
    The panel shows the manual price field only when there is no quote.
  - Dividends are **never stored** when they come from brapi: rate × quantity held on the record date (data-com),
    gross; amortisation is left out. `manualDividends[month]` is the asset's typed total, and replaces brapi's for
    that asset and month only.
  - The hero's total (`investments-hero.tsx`, assets + savings of the **calendar** month), its rulers, "Ativos" and
    "Quanto cada ativo andou" show **today**, whatever month is selected (no price history is fetched). "Proventos"
    follows the selected month: it and the 11 before it.
  - Inside "Proventos", `passive-coverage.tsx` shows how much of the selected month's **fixed** expenses the dividends
    cover (`getPassiveCoverage` in `overview.service.ts`, computed, never stored): the average received per month
    (gross, only what was already paid) from the first month with a dividend within the 12 shown, not a fixed ÷12, so
    a recent start isn't diluted. It can pass 100% (the bar stops there, the number doesn't) and warns under 3
    months. It needs dividends: on the free brapi plan they exist only if typed by hand.
- `workout` — `{ logs, measures }` (`types/workout.ts`, tables `workout_logs` and `body_measures`).
  - `logs[exerciseId][date] = { kg, reps }` (at least one of the two). The exercise id is `<session>-<key>`
    (`pe-extensora`), the same as the old app, so its history lands in the right place; renaming a key in
    `lib/workout/plan.ts` detaches that exercise's history (to move an exercise between sessions or share one between
    two, add it to `LOG_ID_OVERRIDES` there: the supino máquina now sits on Monday but keeps `pu-supinomaq`, and the
    elevação lateral of both days is `pu-elevlat`; `supabase/merge-elevlat-history.sql` folds the old `cp-elevlat`
    rows into it, run once). **The day logged** (owner's request, 2026-12-09) is today, or a past day of the current
    week when its button was tapped in the week card (`pickedDate` in `workout-view.tsx`; a day that hasn't come yet
    still logs into today); the hero, the exercise rows and the session card follow it.
  - `measures[date] = { weight, waist, hips, chest, shoulders, arm, thigh, calf }` (partial; centimetres, weight in kg).
    **`hips` stays valid in the schema but is hidden** (owner's request, 2026-12-09, goal is gaining mass): not in the
    form or the list (`HIDDEN_MEASURE_KEYS` in `format.ts`), and the form keeps a day's stored value instead of erasing it.
  - The **plan itself** (4 sessions, exercises, warm-up, rest) is fixed content in `lib/workout/plan.ts`, not data.
    Each exercise lists the muscles it works (`muscles`: 1 = direct set, 0.5 = indirect). Warm-up weights and the
    "previous" line (`services/workout.service.ts`), and everything below, are computed, never stored:
    - **Strength** (`services/workout-strength.service.ts`): the estimated 1RM of each day (Epley, `kg × (1 + reps/30)`)
      is the metric of "Cargas" and "Recordes", so more reps at the same load count. `getProgressAdvice` replaces the old
      load hint: top of the range hit at the last load → raise (+2.5–5%, or +5–10% for lower body); `STALL_SESSIONS`
      (3) sessions in a row without passing the best → check sleep, food and adherence first; otherwise hold the load and
      chase one more rep. `getRecentRecords`: the sessions that passed every earlier 1RM, last 28 days.
    - **Volume and consistency** (`workout-volume.service.ts`): sets per muscle per week (`SETS_RANGE` 10–20, the range the
      hypertrophy reviews most point to; a reference, not a stored goal). "Planned" is the plan's sets; "done" is the plan's
      sets of the exercises logged this week (the app stores one working set per exercise per day, not each set). Consistency:
      days with ≥3 exercises logged in the last 28 days, out of 20.
    - **Body** (`workout-body.service.ts`): the weight as a 7-day average and its pace in kg/week (least squares over the last
      28 days, needs 3 readings spread over 10+ days) against 0.25–0.5% of body weight a week (`WEEKLY_GAIN`, the usual
      reference for lean gain; a convention, not a rule), and how waist, arm and thigh changed in 28 days.
    Per-set logging (to count real sets and know whether every set hit the top of the range) is **not built**: it needs a
    database change (schema, rows, `replace_data`, backup) and was left for later.
  - Load and reps inputs save **on blur** (one write per field edit, not per key). `importLegacyBackup` merges the old
    app's `treino-backup-*.json` (`{ app: "treino", loads, measures }`) into the account instead of replacing it.
- `suggestions` — `Record<month, { researchedAt, items }>` (`types/suggestion.ts`, table `buy_suggestions`, one row per month; owner's
  request, 2026-12-15): the **monthly buy research**, a list to study, not advice. **Who researches:** the owner comes
  to Claude Code each month and asks for it; Claude searches the web and writes `suggestions/rumo-sugestoes-YYYY-MM.json`
  (`{ app: "rumo-suggestions", version: 1, month, researchedAt, items }`, schema `suggestionFileSchema`), and the owner
  imports it in Configurações → Seus dados → "Sugestões de compra" (`importSuggestionsAction`). The app never fetches or
  generates it, so nothing is spent on brapi or OpenAI. At most **5 per class** (`stock`, `fii`, `etf`, `fixed`), no repeats.
  Stocks and FIIs carry `price`, `dividends` (12 months per share, gross), and for stocks `eps` and `bvps`; the app
  computes the ceiling from them (`suggestion.service.ts` → `calculatePriceCeiling`, the premises `DEFAULT_ASSUMPTIONS`:
  Bazin 6%, Gordon 12% / 5%; FII only Bazin) and ranks by the **margin of the lowest value**; those without a ceiling go
  last. ETFs (`ticker`, `price`, no ceiling) and fixed income (`instrument`, `issuer`, `rate`, `maturity`, `liquidity`) keep the file's
  order, which is Claude's ranking. Every item has `reason`, `risks`, optional `facts` (label/value pairs) and `sources`:
  the numbers must come from sources that can be checked, and a figure that wasn't found is left `null`, never guessed.
  Importing a month again replaces it. Part of the backup (`suggestions`, optional like `workout`).
- `house` — `House` (`types/house.ts`, tables `house_settings`, `house_bills`, `house_purchases`, `house_boxes`; writes
  in `house.service.ts`, every number computed in `house-summary.service.ts`, tested).
  - **Card invoice closes on the last day of the month** (owner's request, 2026-12-19; `getClosingDate` in `house-summary.service.ts`, tested): from January 2027 month M is the calendar month (1 to the last day). Up to November 2026 it closed on the 26th (M covered 27 of M−1 to 26 of M), and those invoices stay as they were; **December 2026 is the transition, 27/11 to 31/12**, so purchases of 27–30/11 already in December stay there (owner's request). Variable-length cycles are fine everywhere (weeks, pace, weekly limit) because they all read `getInvoiceCycle`. A purchase is `{ date,
    category: market | meat | fuel | installment | other ("Outros": no goal, not in the weekly food; a database from before it needs `supabase/add-house-other.sql`), amount, note, installments, checkedMonths }`. **Whose card** (two cards, one per person): a tap on the check cycles empty → lime (second person) → pink
    (`--partner`, first person) → empty. **Standard across the house page** (owner's request): the first person (Thais) is
    pink and the second (Julio) green, everywhere a person has a colour (`PERSON_COLORS`). No column and no other control (owner's request: only the check's colour, no new
    SQL): pink is a `[0]` prefix in `note`, read and written only through `lib/house-card.ts`; an installment one
    repeats on the next invoices with `amount` each.
  - Bills have `flow: expense | income` (incomes are deducted before the split: the father's INSS, an extra). Fixed ones
    carry forward like fixed expenses (`amounts`/`overrides`); **variable** ones count only the month typed ("conta não
    chegou"). A bill with items (`parentId`) is worth their sum. "Cartão da casa" (the invoice) and "Caixinhas" (deposits
    of the month) are automatic lines. **Each person pays half** of `total − incomes`; `settings.paid[month]` marks it.
  - Boxes: `openingBalance` never counts as a month's bill, deposits do, withdrawals don't. A box may cover a bill, worth the sum of its
    items when it has them ("12 meses de Unimed") or have a target.
  - "Comida da semana": market + meat by purchase date, Sunday–Saturday weeks inside the invoice cycle (a piece under 4
    days joins its neighbour), against **the month's market + meat goals** (`getMonthlyFoodBudget`; with no goals, `settings.weeklyLimit` × the weeks, a field that is no longer in Configurações and stays stored only because the column is required). **Each week gets its share of what is left of the goal** (left ÷ weeks still to come; R$ 1.300 over 5 weeks starts at R$ 260 each), **and a week that spends more than its share has its limit raised to what it spent, the rest of the goal being split again among the following weeks** (owner's request, 2026-12-20; `getWeekLimits`, tested, computed, never stored: R$ 621 in week 1 leaves R$ 679, so R$ 169,75 for each of the 4 others). Spending less than the share gives nothing back to the next weeks; the cents of the division stay in the last week; when the goal runs out the weeks still to come have limit 0. Since the limit rises to the spend, **a week only counts as over when the month's whole goal is passed** (owner's correction, 2026-12-20; `WeekLimit.over`, the part of that week's spending beyond the cumulative goal: only that is amber; otherwise no red). **The card was redone to be easier to read** (owner's request, 2026-12-20; `food-week-card.tsx` + `food-week-row.tsx`, numbers from `getFoodMonthStatus`, tested: per week `left`, `passed` = `borrowed` (came from the next weeks, not an overrun) + `over` (beyond the month's goal)): no header pill; a sunken box on top answers **how much still fits this week** (big number; amber "+R$" only when the month's goal was passed; "Por semana" before the invoice starts, nothing when it has closed) and "No mês R$ X de R$ Y · restam / sobrou / passou" with a thin bar. Each week says "R$ gasto de R$ parte" and then "cabem mais" (current), "sobrou" (past), "+R$ das próximas" (muted, with a line saying it came from the following weeks, which got smaller) or "▲ estourou" (amber); a week still to come says "pode gastar R$ X", with a line when its share is smaller than the equal one, or "a meta do mês acabou". Bar: the share's room in a faint green up to the tick, the spend in `parcel`, what came from the next weeks in a paler green, and only the overrun hatched amber.
  - The house share is **not** added to the dashboard's expenses (owner's answer): the two are independent.
  - **Receipts (notas fiscais)** (owner's request, 2026-12-19; table `house_receipts`, `HouseReceipt` in `types/house.ts`, one row per note, **items in a `jsonb`** array): **the owner photographs the receipt and an AI reads it** (owner's request, 2026-12-19, replacing the NFC-e QR reader of the same day, which was **removed**: Santa Catarina's site ends the QR path in a captcha; don't bring back `qr-reader.tsx`, jsQR, `receipt-parser.service.ts` or the Fazenda fetch). "Escanear nota" (button in "Lançar compra", `receipt-sheet.tsx`) has "Tirar foto" (a hidden `<input type="file" capture="environment">`, which opens the phone's camera) and "Escolher da galeria" (the same input without `capture`). The browser shrinks the photo to JPEG, longest side 2400 px, under 3.5 MB (`shrink-photo.ts`), and POSTs it as `multipart/form-data` (`photo`) to `app/api/receipts/route.ts`, which **goes the same way as "Análise com IA"**: checks the session, needs `OPENAI_API_KEY` (503), accepts only JPEG/PNG/WebP up to 4 MB, counts the request in the **same daily limit** (`consume_ai_request`, per account, so the house account has its own; nothing goes out if it can't be counted; 429 when it's over) and calls `lib/openai/receipt.ts` (`server-only`, Responses API with the image as a data URL, `detail: "high"`, structured output from `receiptReadingSchema` in `schemas/receipt-photo.schema.ts` via `zodTextFormat`, model `gpt-6.1-terra` by default (`OPENAI_RECEIPT_MODEL` changes it; owner asked for a cheaper model that still reads well, 2026-12-19: half the price of the analysis model, US$ 1 / 5 per million tokens, and better at images than the cheapest, `gpt-6-luna`), reasoning effort `low`, `store: false`; the photo is not kept anywhere). The AI returns store, CNPJ, access key, date, total ("Valor a pagar") and each item (code, name, quantity, unit, unit price, line total, plus `unsure` when the line is crumpled or faded); `isReceipt: false` or no items answer 422. `services/receipt-photo.service.ts` (pure, tested) turns that into a **draft**: texts trimmed to the stored limits, discounts (negative lines) and nameless lines dropped, a missing total becomes the items' sum, a missing or future date becomes today and is flagged, the **access key is checked by its mod-11 check digit** (`isValidAccessKey`) and the **CNPJ is taken from inside the key** (digits 7–20, `cnpjFromAccessKey`) when it is valid, else the CNPJ the AI read. **Before saving, a review screen** (`receipt-review.tsx` + `receipt-fields.tsx` + `receipt-item-editor.tsx`) lets the person fix everything: store, date, total, the key (optional, grouped in fours, says whether it checks out), and each item (a tap opens name, quantity and line total; the unit price is recomputed by `resolveUnitPrice` when the numbers stop matching; "Pronto" clears the amber "Confira esta linha"; add and remove lines); it says how much the items add up to against the total. `finishReceipt` builds the stored note and refuses, in words, a key that doesn't check out, a future date, a zero total or an empty list. **The access key is optional** (owner's answer, 2026-12-19; `supabase/add-receipt-photos.sql`): without it the note is saved the same way, only without the guard against the same note twice. Saving a note **creates a `market` (or `meat`) purchase** with the note's date and total (`note` = store name, one invoice, no installments) and ties the note to it (`purchaseId`); **before that it offers the similar purchases already typed by hand** (`findLinkCandidates`, tested: market or meat, one invoice, no note yet, up to 2 days apart, amount within the larger of R$ 5 and 5%, never more than 20% of the note (a R$ 3,99 purchase was offered for an R$ 8,76 note); at most 3, closest first) in "Essa compra já está na fatura?" (`receipt-link-choice.tsx`) with "Não, é outra compra": an identical one (same day and amount) comes chosen, with none the note is a new purchase, otherwise **the person has to choose** before "Lançar nota" (a double purchase makes each person pay more). Linking sets the purchase's amount and date to the note's (what the card charged); the service only accepts a purchase that is one of the candidates. The photo part is `receipt-sheet.tsx`, the review part `receipt-review.tsx`. **In the purchase's edit window** (`purchase-receipt.tsx`, under the form) the linked note shows its items and "Desligar nota" (asks first): only the note is deleted (`deleteReceipt`), the purchase stays as it is; to get the items back, scan the note again. A wrong category is fixed by editing the purchase. For a new purchase the sheet also asks **"De quem é o cartão?"** (the two people with their colours; optional, a second tap undoes): choosing writes the same state a tap on the check would (`checkedMonths` with the note's invoice month, plus the `[0]` prefix for the first person), so the purchase enters already checked in that card's colour; without a choice the check stays empty. **The manual purchase forms ask the same** (owner's request, 2026-12-19): the quick card and the "Nova compra" window show `card-choice.tsx` (shared with the receipt sheet) for a new purchase only; `addPurchase` writes it the same way (`card` in `addPurchaseSchema`, not stored apart); editing a purchase doesn't show it (the check in the list does that). The 44-digit access key, when there is one, is unique, so the same note can't be saved twice; when the other phone saved it first, the database's unique error (`isUniqueViolation`, `lib/data/errors.ts`) becomes `ReceiptRuleError` and the sheet says the note was already saved instead of the generic "Confira a internet". Deleting the purchase deletes its notes (database cascade and in memory). The two writes go through one queued `persist` (`saveReceipt`); if the note fails, the purchase goes back to what it was (a new one is deleted, an adjusted one restored). A store is the **CNPJ root** (first 8 digits, `storeKey`): branches of a chain count as one store (their codes are usually shared), and "Onde comprou" says how many branches appeared. A product is **store key + the store's own code** (codes mean nothing across chains), so prices are only compared within a chain. **Metrics** (`receipt-metrics.service.ts`, tested, computed, never stored; follow the "Mês a mês" 3/6/12 control, by invoice month): `receipts-card.tsx` ("Notas do mercado": total, per visit, items read, what weighs most (with the store's name when the same product appears twice), where the owner bought) and `prices-card.tsx` ("Preços que mudaram": unit price of the first vs the last note of the period). Both are **rendered only with at least one note** (`notes`, `prices` areas at the end of the board): a card whose `grid-area` is not in the `present` set makes the grid add implicit columns and squeezes the whole board to half the width, so never render a card without adding its name to `present`. It is part of the backup (`house.receipts`, defaults to `[]` in older files).
  **Product metrics** (owner's request, 2026-12-19; `product-group.service.ts` and `receipt-products.service.ts`, tested, computed, never stored, no new SQL; they follow the same 3/6/12 control and are rendered only with at least one note, areas `types` and `compare`): (1) `product-types-card.tsx` ("Por tipo de produto"): the notes' spending by type (Carnes e ovos, Laticínios, Hortifrúti, Mercearia e padaria, Bebidas, Limpeza e higiene, Outros) and the item count of each (the heaviest product per type was dropped on 2026-12-20, owner's request: "O que mais pesa" in "Notas do mercado" already lists it; `GroupStat.top` stays in the service). **The type is deduced from the printed name** (`classifyProduct`: accent-free word prefixes, first matching rule wins, cleaning before dairy so "creme dental" isn't a dairy), because the note carries no category; it is an estimate and the card says so; a wrong or missing type is fixed by adding a term to `RULES`, not by storing anything. (2) "Preços que mudaram" (`prices-card.tsx`) got a top box, **"Subiu desde a última compra"** (`getPriceAlerts`: last note against the one before it, same store, same unit, at least `PRICE_ALERT_THRESHOLD` = 5%, up to 5), beside the first-to-last list. (3) `store-compare-card.tsx` ("Mercado a mercado", `getStoreComparison`): the same product in 2+ stores, **united by the printed name** (accent and case ignored) and unit, since codes only mean something inside a chain; so it is conservative (the same item named differently isn't compared); the price is each store's last note; it says who was cheapest in how many products and the biggest differences. (4) "Comida da semana" (`food-week-card.tsx`): under each week's bar, a thin bar split by product type from that week's notes (`getWeekMixes`, `group-bar.tsx`) plus a "Sem nota" slice for what the week spent without a note; weeks with no note show none. The type colours are `--slice-*` (`product-group-meta.ts`), always beside the name and the value. "O que mais pesa" was already in "Notas do mercado".
- **Backup** (`schemas/backup.schema.ts`): `{ app: "rumo", version: 3, expenses, income, investments, assets, workout, suggestions }`; import
  calls the `replace_data` database function, which replaces everything **in one transaction**, except that a file
  without `investments`, `assets` or `workout` (older v3) keeps the current ones. Never replace data with separate requests. Versions 1/2 (old app)
  are rejected. Any new stored data must be added to the backup and to that function. Backup files and SQL made from
  them hold real data: never commit them.
- Months are `"YYYY-MM"` strings (`lib/month.ts`); do month math there, not with `Date`/timezones.
- Money is a `number` in BRL; round with `round2`, format with `formatCurrencyBRL`, parse masked input with
  `parseCurrencyInput` (`components/ui/currency-input.tsx`).

## Cross-area readings (dashboard)

Computed, never stored (`services/overview.service.ts`, types in `types/overview.ts`); no new tables, nothing in the backup.

- **There is no month-close card** (`month-close-card.tsx`, "Fechamento de <mês>", was removed at the owner's request,
  2026-12-23): don't bring it back. `getMonthClose` stays, only to feed "O que fazer com a sobra" in a closed cycle
  (what was logged minus the month's expenses; unlogged workdays count as zero).
- **No repeated numbers on the dashboard** (owner's request, 2026-12-20, after a UX review): the title row's "Hoje"
  pill has no "N de M dias úteis" count (the calendar's "lançados" count was being confused with it), and the month
  ruler has no "sobre R$ X do salário" line (the hero sentence says the salary). Don't add them back.
- `reserve-card.tsx` ("Reserva"; owner's request, 2026-12-21: a bare list under the ruler gives the amount for
  3, 6 and 12 months, `monthly × months` on the same base as the headline; no title, no "falta", just label and value.
  **The monthly cost of the reserve is always rounded up to the next hundred** (owner's request, 2026-12-21: 2.914,97 counts as
  3.000; `ceilToHundred` in `lib/utils.ts`, applied in `getReserve`'s `commitmentMonthly`, so the card, its months and the
  "Limites" reserve floor agree; `fixedMonthly` stays exact for the other readings, and the card rounds it too only to tell real installments from rounding): months of **fixed expenses plus the month's installments** the savings (`rumo:investments`,
  estimated for the selected month) cover: the same base as the reserve floor of "Limites" (`commitmentMonths`,
  `commitmentWithAssetsMonths`; owner's request, 2026-12-20, so the two pages show the same number), with a line saying
  how long the same reserve lasts once the installments end (fixed only). The surplus stages and reserve goals use this same
  base (owner's request, 2026-12-23); only the coverage line of the analysis prompt still says months of fixed expenses (`savedMonths`). Assets enter **at cost** (average price), not at quote, so the dashboard never calls brapi; the headline
  counts only the savings. The 3, 6 and 12 month marks are a reference, not a stored goal (goals stay removed): 3–6
  is what is usually said for steady income and 6–12 for variable income, which is the owner's (paid by the hour).
- `app/workout/training-card.tsx` ("Treino e trabalho"; **moved from the dashboard to `/workout`**, owner's request,
  2026-12-20: area `training`, full width after "Cargas"/"Medidas", computed in `workout-view.tsx`): last 12 **complete weeks** (Mon–Sun) with ≥3 logged work days and from the
  first workout log on, hours worked vs days trained. Needs 6 such weeks; splits at the median (raised until each side
  has ≥2 weeks) and compares the average hours. Weeks, not months, so there is something to compare in the first weeks;
  the card says it's an observation, not a cause.
- `surplus-card.tsx` ("O que fazer com a sobra", owner's request, 2026-12-08; `services/surplus.service.ts`, only with
  expenses and a known salary): a suggested split of the surplus **the person already has** (owner's request, 2026-12-21: the
  "Sobra atual" tile of "Salário do ciclo", what was logged minus the month's expenses, **not** the forecast; with nothing logged yet it is
  the expenses as a shortfall, "Falta até agora"; what comes in later raises it and the card says so; `isForecast` and `secured` were removed); in a closed cycle, what was
  actually left, under "Sobrou" / "Faltou", with the big number (back since 2026-12-23, when the "Fechamento" card was
  removed). The percentages are **rules of thumb, not research findings** (the card says it's not advice), fixed in
  `SPLITS`, by reserve stage (savings ÷ fixed expenses plus the month's installments,
  `commitmentMonths`, the "Reserva" card's base; owner's request, 2026-12-23): under 1 month 70 reserve / 20 time off and year's costs /
  10 free; 1 to 6 months 70 reserve / 20 invest / 10 free (the time-off slice went into the reserve, owner's request,
  2026-12-17); 6 or more 50 invest / 30 / 20 free (lean months and year's costs
  are one slice, owner's request, 2026-12-17). Without fixed
  expenses or installments the middle one is used. The reserve never gets more than what is missing for 6 months (the rest goes to
  invest). The card's text shows **one reserve goal at a time** (owner's request, 2026-12-08): 3 months of fixed expenses and installments,
  then 6, then 12 (`reserveGoal`), with the months to get there (the saved amount was dropped on 2026-12-20, owner's request: the "Reserva" card beside it shows it); this is only what is written, the split
  and its 6-month cap don't change. **Before the split**, it holds back what the next 6 months can't pay by themselves (the lowest point of their
  running balance). While part of the salary is still expected it says how much is already left over. With a shortfall
  there is no split: extra hours that cover it, and using the savings before the card's revolving credit. Not stored and
  not a goal: the app doesn't track whether it was followed. It sits beside "Reserva" (`reserve:4 surplus:8` from `lg`), and
  its blocks **stretch to the card's full height** (owner's request, 2026-12-23): the value box puts the value at the top and
  the text at the foot, and the slices share the list's leftover height.

## brapi

- Server only (`lib/brapi/`, `import "server-only"`), called through `app/api/quotes` and `app/api/dividends`. Each
  route checks the session itself (`getClaims`): the key's quota must not be open to anyone. The client reads them with
  `app/investments/use-market-data.ts`.
- Before changing a call, read https://brapi.dev/llms.txt and https://brapi.dev/openapi.json; field meanings are at
  `https://brapi.dev/api/v2/dictionary`. Use `/api/v2` routes with `symbols`.
- Endpoints and plans (checked 2026-11-29): quotes `/stocks/quote` (all plans; also FIIs and ETFs); dividends
  `/stocks/dividends` (Startup+), `/fii/dividends` and `/funds/dividends` for ETFs (Pro). Treasury is Pro too and
  isn't used. **The free plan has no dividends** and takes **one ticker per request** (`BRAPI_SYMBOLS_PER_REQUEST`,
  default 1); a refused batch is retried one by one (`fetchBySymbols`).
- **Daily budget (owner's request):** the monthly quota is split over 30 days. The owner's plan has **1,000 a month
  → 33 a day** (`BRAPI_MONTHLY_REQUESTS`, default 1000; set it in `.env.local` **and in Vercel**; the brapi free plan
  used to be 15,000, which is not this account), no rollover, new day at midnight in Brasília. Every request that leaves is first counted
  by `consume_brapi_request` (atomic, `lib/brapi/budget.ts`); if it can't be counted it isn't made. Never call
  `fetch` to brapi outside `brapiGet`. In a 31-day billing cycle, 33 every day would be 1,023: brapi's own 429
  covers the excess.
- The cache is the `brapi_cache` table, **not** Next's (`cache: "no-store"`), so that what is counted is what was sent
  (read in one query per route call, `BrapiStore.prefetch`, not one per ticker; the day's usage is what the last
  `consume` returned, or one query started with the route):
  quotes `quoteCacheSeconds` (at least 30 min; grows with the number of tickers so the day's quota lasts all day: 5
  tickers → about 3.6 h), dividends 24 h, refusals (400/403/404) 24 h. When it can't fetch (day's limit, 429, failure) the last
  good answer is shown with a warning. `brapi_usage` and `brapi_cache` are not in the backup.
- **Dividends only on the 5th and the 26th** (owner's request, 2026-12-15): the account is on brapi's **Pro trial**
  (100 requests that don't renew; each answer with Pro data — dividends, FIIs, balance sheets, full history — uses one;
  35 were left that day). Quotes are the free plan and don't use it. So every dividends endpoint (`/stocks`, `/fii`,
  `/funds`; `isDividendPath`) goes out only on those two days (Brasília time) and only if the cached answer isn't from
  the current window already (`services/brapi-schedule.service.ts`, tested). On any other day the last cached answer is
  shown whatever its age; with none, the "scheduled" problem says when the next search is. Each round still costs one
  request **per ticker** (the free plan takes one per call, plus fund pages), so the real spend is rounds × tickers.
  `startDate` is fixed per window (`getDividendStartDate`) so the URL, and its cache, doesn't change at the turn of the
  month. To change the days, edit `DIVIDEND_FETCH_DAYS`; once the trial ends or a plan is bought, drop this rule.
- Requests go out one at a time (the free plan allows one concurrent). A 429 honours `Retry-After`: a wait up to 3s is
  retried once, a longer one blocks further calls until it ends.
- Any data field may be `null` (`schemas/brapi.schema.ts` is lenient on purpose, unlike the database rows). Always show
  the quote's reference date (`regularMarketTime`, shown in Brasília time).
- To check without a key, use the test assets (PETR4, VALE3; MXRF11 for FII dividends).

## Charts

Hand-built with HTML/CSS/SVG (no chart library). Designed **for the phone first**:

- **Drag to read** (`use-scrub.ts`): no floating tooltips. A finger dragging over a time chart (or a mouse hovering)
  updates a fixed readout above it, so the finger never covers the numbers. The overlay needs `touch-pan-y` so the page
  still scrolls. The monthly charts are read-only: neither tap nor click changes the page's month. In the daily chart a
  tap selects the day. Never put horizontal scrolling on a chart: all columns fit.
- `month-ruler.tsx` (hero): "a régua do mês", one bar split into fixed + installments + singles + surplus. **Owner's request,
  2026-12-21: the hero's big number, its sentence ("Você paga X em contas. Isso é N% do que você ganhou."; short of it, "Isso é mais do que você ganhou."; the earned value is not
  repeated in the sentence) and the ruler's surplus use the salary already earned, not the forecast** (nothing logged yet counts as 0, so the bar is all shortfall; the percentage and the legend shares are of what came
  in; the forecast lives in "Salário do ciclo"). A tick marks
  where the income ends when expenses pass it, and what passes it is hatched amber (`.hatch-over`, also in the forecast
  columns and both legends). The bar is thin (16px) and carries no text: names, values and each share of the salary are in the legend under it. Earned / still
  expected / plan live in the salary card's numbers, not under the ruler.
- `payment-trail.tsx` (top of the expenses card, "Contas de <mês>", in a sunken box before the list): one block per bill of the month, wider for bigger amounts on top of
  a 16px base (so small bills don't become dots), lime when paid (confetti when all are).
- **List order** (owner's request, 2026-12-09; one `components/ui/sort-button.tsx` in each card's header: an outline
  button with an icon and the current order's name, a tap goes to the next one and the last goes back to the first,
  lime when it isn't the default. Pills were tried first and replaced at the owner's request; the rules are pure and tested in `expense.service.ts` and
  `asset.service.ts`, the choice lives in the card's state and is **not stored**; it resets on reload). "Contas de <mês>":
  biggest amount first (always the starting order, owner's request 2026-12-09: no "default order" option) → smallest first (`sortByAmount`, inside each group). There is **no paid/pending filter** (owner's request, 2026-12-09: the whole month is paid at once on the
  card, so hiding the paid ones helps nothing; don't bring it back). "Quando as parcelas acabam": **Acaba primeiro / Maior parcela / Mais parcelas**
  (`sortTimeline`), applied **before** the 5-row cut. "Ativos": **Maior valor / Maior resultado / Nome (A–Z)** (`sortPositions`, inside each
  class; positions without a current price go last in "Resultado"), only when some class has 2+ assets. Other lists
  (forecast, records, measures) are short and chronological on purpose: no order controls.
- From `lg`, the calendar, the bills and "Onde pesa" have **the same height** (owner's request, 2026-12-08).
  `month-expenses-card.tsx` uses `contain: size` there, so its list doesn't count for the row's height (minimum 32rem):
  title and trail stay put and only the list scrolls. The calendar stretches too (`lg:self-stretch`).
  No limit below `lg` (a scroll inside the page's scroll is bad on touch). The list's scrollbar is `.scroll-pill`
  (`globals.css`: 6px pill, `surplus` thumb on a `raised` track); the rest of the app keeps the thin default.
- `top-expenses-card.tsx`: a single segmented bar plus its legend list (`expense-breakdown.tsx`: 4 slices + "Outros",
  **open by default** (owner's request, 2026-12-08: the card has its neighbours' height); from `lg` its items fill the
  leftover height and scroll inside it, colours `--slice-1..4`, validated in that order and kept apart from the fixed/parcel/good/bad meanings). Each row and the readout also give the
  amount **in work hours** at today's rate (`getWorkMinutes`, tested; rounded up to the minute, whole hours from 10h;
  owner's request, 2026-12-20). It
  replaced the donut in the owner's redesign; a treemap, ranked bars and a radar were rejected before.
- "Próximos meses" (`forecast-section.tsx`, `forecast-chart.tsx`) is **one card** that
  replaced both the old forecast card and "Quanto dá pra juntar" (owner's request with a design picture, 2026-12-08;
  drawn in the app's colours). **Nothing above the chart** (owner's request, 2026-12-08): the "dá pra juntar" headline,
  the verdict, the per-month readout box and the list's "Acumulado" column were removed; don't bring them back. The chart
  is **read-only, with no drag or hover** (the exception to "drag to read"). One column per month (fixed, installments,
  singles, surplus) filling its slot; its top is the income. Only when expenses exceed it the column passes a tick that
  marks the income, hatched above it, and the legend says so. No y-axis: the surplus is written over each column when the
  card is wide enough; otherwise the numbers are only in the list. Footer: legend and how the
  income is counted. The range is **6 or 12 months** (the 24-month option was removed at the owner's request, 2026-12-09:
  with 24 columns no number fit on the chart). **Two marks added the same day** (owner's request): a flag under the month
  where a purchase has its **last installment** (`ForecastMonth.ending`, also in the column's `aria-label`; the list
  already said "acaba: …"), and a **dashed outline on the surplus** (2px, coral `border-meat`, not a green, owner's request 2026-12-21: `lime-line` vanished over the lime in the light theme; amber is the shortfall and `single` the one-offs, so neither was used). **The surplus of a column has two parts** (owner's request, 2026-12-21; `splitSurplus` in `income.service.ts`, tested):
  solid lime = what the salary already earned leaves after the month's expenses, dashed = what only exists if the rest of the
  salary is logged (the whole surplus when nothing is logged yet, the current month's remainder while days are still open),
  the same "no entry" vocabulary as the calendar; the number on top is still the whole surplus, the column's `aria-label` gives
  both parts; the legend names both, only when they exist. A second pill switches to a **list** (`forecast-table.tsx`, brought back at the owner's request,
  2026-12-08; amounts without "R$" so the columns fit half a row; from `lg` it scrolls inside the card). There is **no**
  accumulated-area chart any more. A radar was **rejected by the
  user** — don't bring it back. The design prototype let a column change the month; that was **not** adopted.
- `installments-card.tsx`: three numbers and one bar per open purchase up to its last month (window 6–24 months,
  independent of the forecast range).
- **Recovered days** (owner's request, 2026-12-08): in the calendar, what passes a normal day fills the logged days of
  the same cycle that stayed below it (including "Não trabalhei"), oldest first, whether the extra came before or after,
  in its own tone, forest green in the light theme and pale mint in the dark one (`--cell-recovered`; text over it is `text-on-cell-recovered`), stacked right on the day's own fill, **no gap** between the two: owner's request, an exception to the 2px rule). Weekends have no normal day, so
  all of it is extra; days without an entry aren't "lost". `getRecovery` in `income.service.ts`, computed, never stored:
  the cell's number stays what was earned. A number crossed by the edge of the recovered band gets its own `bg-surface`
  patch (`EDGE_TEXT`), since no text colour reads on both sides. Legend and the "Recuperado X de Y" line are in `calendar-legend.tsx`.
  While something is still missing, the line under it says the **new hours per day** that recover it (owner's request,
  2026-12-08; `getCatchUp`): the missing amount in hours at today's rate, split over the unlogged workdays from today to
  the cycle's end, added to `hoursPerDay`, rounded up to the minute. Past unlogged days don't count. Nothing is shown
  without a day left (closed cycle included); above 24h a day it says it can't all be recovered.
- `earnings-calendar.tsx` ("Ganhos por dia") is a view of the cycle and the day picker (fill height = the day's amount, full from a
  normal day up, then in its own green, `--cell-full`, with `text-on-lime` — the owner's choice; faint numbers = planned value, dashed border = workday without entry; amber with a dot when that day has already passed). The day's hours are entered in `today-card.tsx` ("Lançar hoje", `earning-form.tsx`: the dark `--deep` card next to the
  hero; it is **the** day form, for today by default and for whatever day is picked in the calendar, then titled "Lançar
  horas"; "Dia normal", Manhã/Tarde, "Não trabalhei", "Apagar"). `accumulated-card.tsx` ("Salário do ciclo") is two columns:
  the forecast, four number tiles ("Sobra prevista" = **plano do ciclo** − expenses, not the forecast, so it doesn't turn into what was earned when
  the cycle closes or nothing is left to log (owner's request, 2026-12-23); "Faltam no mês" in `bad` when short; owner's request, 2026-12-15: it and the hero's big number swapped, so the hero now shows the **salário já ganho** and the surplus lives here —, sobra atual (o já ganho menos os gastos do mês; "Falta até agora" em `bad` quando negativa, owner's request, 2026-12-20, replacing the média por dia), a lançar — with the amber "N já passou · lançar" link to the
  oldest unlogged day —, plano do ciclo; they replaced the old stats strip), a line with the **hours logged in the cycle against the plan's** (owner's request, 2026-12-20; `getCycleHours`, tested: manhã + tarde of the days with hours, every workday at `hoursPerDay`; days logged only in money are counted apart and said, never converted) and the "já paguei o mês?" message on the left (since 2026-12-20 it only says what the tiles don't: the day the expenses were covered or, in an open cycle, about how many work days are still needed; the "Pelo previsto, cobre… e sobra X" sentence and the amount still missing were removed because they repeated the tiles, owner's request);
  on the right two areas, earned and expected, over horizontal bands for what the salary covers (fixed → installments →
  singles) with the month's expenses as a goal line.

`/house` (owner's request, 2026-12-16, from their design `Casa · dezembro`, in the app's colours and font): board
`head split entry card week buys bills boxes` (`app/house/board-layout.ts`; phone order: split, entry, card, week, buys,
bills, boxes; from `lg` the week sits under the card and the purchases list, titled "Compras da casa", is beside both,
scrolling inside their height; bills and boxes share the row below, half each, at the boxes' height: the bills card is minimal (no dots or subtitle, only the tiles scroll). Owner's request, 2026-12-17).
**The bills are tiles, not a list** (owner's request, 2026-12-20; `bill-tile.tsx`): a grid of `auto-fill` tiles of at
least 8.5rem (two per row at 360px), name on top and the value big; a tap edits. A variable bill that hasn't arrived is a
dashed amber tile ("Não chegou"); "Cartão da casa" and "Caixinhas" are automatic tiles (icon, "automático", no tap); a
bill with items is a full-row group tile (its name and sum edit the parent, one small tile per item edits that item);
incomes sit in their own grid, "Abatem antes de dividir", on `lime-soft` with "−" in `good`. An agar.io-style version
(circles sized by value on a squared field) was tried the same day and **rejected by the owner**: don't bring it back. `split-card` (hero: what each pays; the "Quem paga a casa" bar was removed on 2026-12-20, owner's request: its two halves were always equal and the sentence already gives total, incomes and the rest; on the same day, owner's request "muito vazio", it got a pill beside the big number with how much each share changed against the previous month (arrow and sign; "até agora" while the invoice is open; none when the previous month had no bills) and **"Contas e cartão da casa"** (`house-cost-ruler.tsx`): a thin bar split into Contas (`bg-accent`) and Cartão da casa (`bg-parcel/70`), with tiles giving value, share of the two and how many bills or purchases (the Caixinhas slice was removed the same day, owner's request: they have their own card; don't bring it back); the two people's rows share the card's width),
`purchase-entry-card` (quick entry beside the hero, **description field only for Parcela and Outros** (the edit and header forms always have it);
owner's request, 2026-12-17; it is the page's `--deep` card, with `.deep-scope` in `globals.css` retoning the form
fields; **redone 2026-12-20**, owner's request "deixar o layout mais bonito": "Escanear nota" is an outline pill in the
title row (icon only under a 20rem card), then the amount alone and big (64px field, 30px `display`), "Categoria" as
tiles with the icon on top (`category-picker.tsx`, five in a row from a 24rem card, 3 + 2 below), then Data and "De
quem é o cartão?" side by side from 24rem, and "Lançar compra" at the foot. The icons carry each category's colour,
`CATEGORY_META.tone`, and `.deep-scope` swaps `parcel`, `meat` and `single` for their dark-theme tones so they read on
the dark card in both themes. The chosen category and person get a **lime outline** on a faint lime tint, not a solid
lime fill: the icon keeps its colour and the only solid lime in the card is the submit button), `boxes-card` (a plain card like the others), `invoice-card` (no "No dia a dia foram X dos Y previstos" footer and no open/closed in the subtitle since 2026-12-20: "Ritmo do mês" and the header pill say it),
`food-week-card`, `bills-card`, `purchases-card` (category filter, "conferida" check, and since 2026-12-20 **each card's total**: `getCardTotals`, tested, what was checked in pink or green plus what is still unchecked; a checked purchase without the prefix is green, as the check draws it).
**Tabs Este mês / Mês a mês / Notas fiscais** (owner's request, 2026-12-20, like Carteira / Estudar on `/investments`; `HouseTab` in `house-header.tsx`, state `tab` in `house-view.tsx`, **not stored**, the page always opens on Este mês): the header (`house-header.tsx`: eyebrow, month selector, the tabs) shows the invoice pill on Este mês and the 3/6/12 period control on the other two (the old "Comparativo · Mês a mês" heading row and its `history` area are gone). **Este mês** has `split entry card week buys bills boxes`; **Mês a mês** `cost changes pace cats`; **Notas fiscais** `notes types prices compare`, and with no note at all only `receipts-empty-card.tsx` (in the `notes` area, with "Escanear nota"). The board just redoes itself with the `present` set.
**"Mês a mês"** (areas `cost changes pace cats`, `house-compare.service.ts`, tested; 3/6/12 months up to
the selected one, only months with something, never example numbers): `cost-history-card`, `changes-card` (selected month
against the one before; a bill, or an item of one, with a value in only one of the two months is left out of both sides and named under the bars, `Comparison.missing`: counted as zero, a bill that hasn't arrived looked like savings), `pace-card` (market + meat + fuel against the goal: one bar with a mark at today's share, the months at the same day, and
what fits per week, never per day, owner's request; the line chart was replaced at the owner's request, 2026-12-17; narrower than the categories card) and
`category-history-card`. Every card of the section has an icon beside its title, like "Ritmo do mês" (owner's request, 2026-12-19), and the categories card shows each category's icon (`CATEGORY_META.icon`, tinted by `tone`) instead of the coloured square. Category colours:
`parcel` market, `--meat` meat, `slice-5` fuel, `single` installments, always beside the name.

`/workout` (owner's request, 2026-12-08: redrawn in the language of the dashboard and investments designs; there is no
design file for this page. No month selector, it is about today and the week):

- **Layout** (`BOARD` in `workout-view.tsx`; areas `head hero week stats session volume records loads measures training posture guide`):
  the session's name as the page title with a "Hoje" pill, the summary beside the dark week card, four number cards, the
  exercises across the whole width, "Séries por músculo" beside "Recordes", "Cargas" beside "Medidas", "Treino e trabalho" across the width, then "Lordose" and
  "Sistema" side by side. Phone order: head, week, hero, session, stats, then the rest. From `lg`, "Cargas" and "Medidas"
  stop at 48rem (only their lists scroll). "Lordose" and "Sistema" (`collapsible-card.tsx`, a `<details>`) **start closed**
  (owner's request, 2026-12-09: reference text, not daily use) and scroll inside at 32rem when open; the physio notices
  stay outside that scroll. No limit below `lg`. The old "Registro" card is gone: each exercise in "Cargas" lists its last
  6 sessions under the chart (copy and import from the old app are in Configurações).
- `workout-header.tsx` (`head`; its "Hoje" pill has no "N de 5 treinos" count since 2026-12-20, owner's request: the
  week card right below shows it), `workout-hero.tsx` (`hero`: exercises logged on the day being logged, the sentence about
  the day (in the middle of today's session it names the **next exercise** instead of repeating how many are left,
  owner's request, 2026-12-20) and "a régua da sessão", a thin bar with one segment per exercise sized by its sets, lime when logged; no
  legend, the counters are above it), `week-card.tsx` (`week`, `--deep` card: trained days of the week and the five days,
  each with its session's icon (`session-icons.ts`: Perna = footprints, Empurrar = open hand, Puxar = gripping hand, Extra = dumbbell; owner's request, 2026-12-15, replacing the dot that marked today, which is now only said to screen readers), trained ones checked, the chosen one lime; the other days fill from the bottom as that day's session exercises are logged (`getWeekProgress`, owner's request 2026-12-16); tapping switches the session on screen and, on a day that
  already passed, makes it the day logged; on weekends it opens Monday's) and `workout-stats.tsx` (`stats`,
  `components/ui/stat-card.tsx`, shared with `/investments`; owner's goal is **gaining mass**, 2026-12-09): "Constância",
  "Peso" (7-day average and kg/week against the lean-gain band, in words: below / inside / above), "Cintura" and
  "Braço · coxa" (change in 4 weeks). The old "séries da sessão" and "último treino" cards were removed.
- `muscle-volume-card.tsx` ("Séries por músculo", `volume`): one bar per muscle, pale = planned, lime = done this week, a
  tick at 10, and a written warning under 10 (hamstrings and anterior delts are expected to show it until the plan
  changes). `records-card.tsx` ("Recordes", `records`): the sessions that beat the previous best 1RM, under a box with the
  **whole plan's load advice** (owner's request, 2026-12-20; `getProgressSummary`, tested): which exercises can raise
  the load and which are stalled, the same rule as `advice-note.tsx`, shown only when one of the two lists has something.
  `advice-note.tsx`: the line under each exercise (raise / hold / stalled).
- `session-card.tsx` + `exercise-row.tsx`: the exercises ("Exercícios"); from a card width of `@3xl` each is a **table
  row** (what to do, load, reps, rest; labels only for screen readers), stacked below that. Each row is `memo`'d by its
  own `log`, so typing in one doesn't redraw the others. `rest-timer.tsx` is a fixed glass strip counting by the clock (not ticks), keyed per request; a ring around the time empties as the rest runs out (owner's request, 2026-12-16).
- `loads-card.tsx` ("Cargas") and `measures-card.tsx` ("Medidas") share `progress-list.tsx` + `progress-chart.tsx`: a
  list with sparklines, the picked item opens the big chart (drag to read, points placed by date, not evenly spaced;
  `surplus` stroke, a second series in `single`). Arm and calf share one chart. "Cargas" plots the estimated 1RM, not
  the raw kg (the list shows the real `kg × reps` of the last session). `guide-card.tsx` ("Sistema", static text in accordions;
  the weekly-sets table moved to "Séries por músculo", computed from the plan) is below.
- `posture-card.tsx` ("Lordose"): stretches and strengthening for lordosis, fixed content in
  `lib/workout/posture.ts` (from web research, 2026-12-06: Healthline, Tua Saúde, HSS, WebMD), in accordions. Doses are
  the sources' where they gave one, otherwise conservative suggestions. It carries a physio-clearance notice
  (scoliosis); don't present it as medical advice.
  - **One check per group**, Alongar and Fortalecer (owner's request, 2026-12-22; a check per movement was tried the
    same day and replaced: don't bring it back). It is per day and follows the day
    logged on the page (today, or the past day picked in the week card). **No new SQL:** it is a row in `workout_logs`
    with the id `po-stretch` or `po-strength` (`postureLogId`), `reps: 1` and no load; unchecking deletes it. So it syncs between devices
    and is in the backup. `getTrainedDates` **skips the `po-` ids** (checking only posture isn't training), and the other
    readings only look at plan exercises (`EXERCISE_INDEX`); anything new that walks all of `logs` must skip them too.
- The header's add button opens the body-measures **modal** (`measures-form.tsx`, lazy, inside
  `<Sheet variant="modal">`: centred from `sm`, a bottom sheet on phones; owner's request, 2026-12-09, from their
  design pictures). Tip box, day + weight, the circumferences in a grid (three per row; on phones the weight is the big
  centred number and each measure a row), and from `sm` "Como fica no treino" (`measures-preview.tsx`: what the Peso,
  Cintura and Braço · coxa cards will show with what is typed).
- Items marked `flag` in the plan (abdominal, serrote) need a physio's clearance (scoliosis): amber, with a badge.

`/investments` (owner's request, 2026-12-08: redone from their design file `Rumo — Investimentos.html`, drawn for the laptop; other sizes are ours):

- **Layout** (`BOARD` in `investments-view.tsx`; areas `head hero work stats assets div limits freedom suggestions ceiling`): title and month, then the net worth card beside the dark "Seu dinheiro trabalhando" card (the owner moved it back here on 2026-12-09, after it had been sent to the end of the page), the strip of numbers (valem hoje and contra o CDI: both in the `stats` area, the cards stretch to the tallest), "Ativos" beside "Proventos", and "Limites" and "Viver de renda" in a row of two (6/6). "Evolução" is no longer a card: it is a section inside "Viver de renda" (owner's request, 2026-12-16; `WealthSection` in `wealth-card.tsx`) and, with a goal, **it is the progress bar**: the 12 months of net worth as bars scaled to the next goal step (25, 50, 75 or 100% of the target) that reaches the highest total, with a dashed line at that step (`MiniBars` `scaleMax` and `markers`), and a sentence naming it. Without fixed expenses it stays a compact standalone section (total, 36px bars, legend) (the "Aportes" card was removed, owner's request, 2026-12-15; don't bring it back; `summarizeContributions` stays for the analysis prompt), "Preço teto" across the full width at the end. Laptop and wide are the same structure (8/4, 12, 8/4, 4/4/4); tablet has two columns with "Ativos" full width; phone one column in order of use. "Limites" and "Viver de renda" stretch to the tallest of the two, with no scroll (owner's request, 2026-12-08; the limit rows spread out and the footnotes sit at the bottom). "Ativos" and "Proventos": from `lg` they stretch to the same height, up to 56rem, and scroll inside with `.scroll-pill` (owner's request, 2026-12-08; no limit below `lg`). In "Ativos" only the positions scroll (column titles stick; the reserve band and footnote stay); in "Proventos" **only the payments list scrolls** (owner's request, 2026-12-09; title, month total, notices, the 12-month chart and the coverage box stay fixed, and the list's footnote sits under the scroll). The balanced-columns body (`MASONRY_CLASS`) is no longer used here, only on the dashboard and `/workout`. Without assets there is no `stats` (so no `stats` strip), `div`, `limits`; without assets or savings no `work` or `evolution`. `work` and `stats` are in the first paint (the top rows don't shift); the rest comes after it. Card titles are `panel-header.tsx` (20px, with the card's icon beside it, as before the redesign; the stat cards keep their icons too).
- **Tabs Carteira / Estudar** (owner's request, 2026-12-16; `InvestmentsTab` in `investments-header.tsx`, state `tab` in `investments-view.tsx`, **not stored**, the page always opens on Carteira): a `SegmentedControl` beside the quotes pill (the count beside "Estudar" is the number of suggestions of the picked research). **Estudar** shows only `head`, `suggestions` ("Para estudar") and `ceiling` ("Preço teto"); **Carteira** has everything else. The board just redoes itself with the `present` set. The quotes pill shows only on Carteira.
- `investments-header.tsx` (`head`): "Investimentos" eyebrow, the month selector (`MonthSwitcher compact`; the only month selector on the page), "Mês atual" when away from it, and a pill with the newest quote's time and "N de M consultas hoje" (brapi usage). Warnings and "Tentar de novo" stay inside "Ativos".
- `investments-hero.tsx` + `wealth-ruler.tsx` (`hero`): "Patrimônio hoje" (assets + savings of the calendar month), the month's **contribution** sentence (owner's request, 2026-12-20: it replaced the yield sentence, which repeated the values of "Seu dinheiro trabalhando" right beside it; don't bring it back): what was bought in assets in the selected month (and sold, if any), the streak of months with purchases from 3 on, and the average of `summarizeContributions` (only from 2 active months); with no assets it says everything is in the reserve. Savings deposits aren't operations, so they don't count. Then "Onde está o dinheiro": one thin bar with `--slice-1..6` per class and `--slice-rest` for savings, a legend grid with value and share. The old "o que você pagou e o que vale" track and the gain line under the total are gone: that is now the "Ativos valem hoje" number.
- `work-money-card.tsx` (`work`, "Seu dinheiro trabalhando"): the selected month's yield (net, estimated) plus dividends (gross) measured in the user's work, on the dark card (`--deep`, `--on-deep*`, `--deep-fill` tokens, in both themes). One thin block per weekday of that month's pay cycle in a single row, each a day of `hoursPerDay`, filled bottom-up (yield lime, then dividends `--deep-fill`, with no gap between the two: owner's request, 2026-12-08). Past a whole month, the blocks keep only the proportion. Computed by `getWorkEquivalent`, never stored.
- `investments-stats.tsx` (`stats`, only with assets): **two** cards. The old reserve-yield, dividends and "aportado" cards were removed on 2026-12-09 (the same numbers were in the hero sentence, the dark card and "Aportes"), and so was a "Próximo aporte" card (owner's request, 2026-12-09, after it had been built: where the average contribution should go, capped by the month's surplus; it and its service were deleted, don't bring it back) and a "Resultado com proventos" card (owner's request, same day: the owner didn't type every dividend received since starting, so a total result with dividends means nothing; don't bring it back). (1) "Ativos valem hoje": value, the **price** gain over cost (no dividends) and, below, the result after the estimated income tax of selling everything. (2) "Contra o CDI": `getPerformance` in `services/asset-performance.service.ts`, computed and never stored: the same purchases and sales on the same dates as if they had gone to a CDI at 100% (the typed rate, gross), against value today + sales + dividends received, and the difference in reais; with 180 days or more of history it also gives the annualised return (XIRR, `MIN_DAYS_FOR_ANNUAL`) against the CDI, otherwise it says the period is too short. **Known weakness:** it counts only the dividends known (brapi paid plan or typed), so with incomplete dividends it understates the portfolio; the card says so. A position with no current price counts at cost, so it adds nothing. **Tax** (`estimateSaleTax`, `SALE_TAX_RATES`): what selling everything today would owe, only on positions with a price and a gain: 15% stocks, ETFs, crypto and international, 20% FIIs, the regressive table for Tesouro from the first purchase. It is an **estimate**: it ignores the R$ 20 thousand a month exemption on stock sales, the R$ 35 thousand one on crypto, loss offsetting and custody fees. The rates were not confirmed in the 2026-12-09 research; check them before relying on the number.
- **Redesigned 2026-12-16** (owner's request, design `Repensados · Para estudar e Preço teto`; **supersedes the tiles below**): `suggestions-card.tsx` + `suggestion-row.tsx` + `suggestion-detail.tsx` + `ceiling-axis.tsx`. The class pill sits in the header; on the left a **ranking of rows** (position, ticker and name, a ruler from 60% margin to the ceiling with the price dot and the ceiling tick — `getRankPosition`, same scale on every row — and the margin in big type; ETFs and fixed income have no ruler); on the right (from `@4xl`) the detail of the picked row: the **axis of the methods** (price dot, margin band, ceiling tick, other methods as thin ticks; a method with no result says why), why it is on the list, the risks in an amber box, the facts as a grid, the sources and **"Abrir no Preço teto"**, which sends the research numbers to the calculator (`ceiling-prefill.ts`, a tiny external store, nothing stored), opens it and scrolls to it. The ranking still sorts by the lowest method (Graham included); the owner can take a method out only in the calculator.
- (old tile version, kept for the data rules) `suggestions-card.tsx` + `suggestion-tile.tsx` + `suggestion-detail.tsx` (`suggestions`, "Para estudar", owner's request, 2026-12-15, full width right above "Preço teto"): reads the stored research of the **selected month**
  (or the most recent one before it, and says so; `pickBatch`), one pill per class that has items (Ações / FIIs / ETFs / Renda fixa, not stored), the top 5 of the
  class as **tiles** in a grid (1, 2, 3 and 5 columns by width; owner's request, 2026-12-16, instead of a list): position, ticker, name, price (or rate and maturity) and a gauge of the price against the ceiling with the margin in words. Tapping a tile (the first by default; not stored) opens, in a panel under the grid, the reason, risks, sources, each method's value and the facts. Tickers already held get a "Na carteira" pill. The footnote
  gives the research date and says the numbers can be wrong and aren't a recommendation. Without research it explains how to get one. Nothing is fetched.
- **FII methods** (owner's request, 2026-12-18, replacing Bazin for funds; `FII_METHOD_IDS` in `price-ceiling.service.ts`; the stock methods are unchanged): **Yield mensal** (`monthlyDividend ÷ monthlyYield`), **Yield anual** (12-month income ÷ desired annual yield, the same maths as Bazin) and **P/VP** (`VP per share × desired P/VP`, VP is `bvps`; no result without it). Starting numbers are the owner's text example (0,8% a month, 10% a year, P/VP 0,90: `DEFAULT_ASSUMPTIONS.fii*`); a suggestion fills the monthly income as its 12-month income ÷ 12. The two yields are the same ratio on different scales and the P/VP measures a discount on equity, not return (cards say so); the lowest valid value is still the ceiling and "Tirar da conta" drops one. The text's "margem de segurança" field was **not** added: the card already shows the margin between price and ceiling. Ranking of FII suggestions now uses these three (the 10% yield makes FII ceilings lower than the old 6% Bazin).
- **Redesigned 2026-12-16** (same design; **supersedes the layout below**, the math is unchanged): `price-ceiling-card.tsx` (header: "Dados de TICKER ×" chip when numbers came from a suggestion, Ação/FII pill, fold) wraps `price-ceiling-body.tsx` (keyed by the send, so a new send restarts it). Top: a green result box (ceiling in big type, "pelo Gordon, o menor dos métodos que contam", the **Cotação hoje** field, the margin in words and the shared axis). Then **one card per method** with its fields, the **worked calculation** with the typed numbers, a margin pill, and a **"Tirar da conta" / "Contar"** button (`ignored`, state only; an ignored method shows its value struck through and stops competing for the ceiling: `calculatePriceCeiling(..., ignored)`); the lowest counted one has the TETO badge; Gordon shows its value at growth −2, current and +2 points (`getGordonSensitivity`). The checklist became **"Antes de comprar"** with three states per indicator (sem marca = a verificar, passou, atenção; `countChecklist`), a segmented bar and counts, groups as cards with their own summary, and the research numbers (P/VP, ROE, payout...) beside the matching indicator when the data came from a suggestion. Marks are still state only. `readChecklist` and its levels were removed.
- (old layout, kept for the data rules) `price-ceiling-card.tsx` + `price-ceiling-results.tsx` (`ceiling`, "Preço teto", owner's request, 2026-12-15, the calculator at brapi.dev/calculadoras/preco-teto; `services/price-ceiling.service.ts`, tested): **pure math on typed numbers**, nothing fetched (no brapi call, no quota), stored or in the backup; leaving the page clears it. It is not tied to the portfolio and shows even with no assets. Layout (owner's request, 2026-12-16): the summary (lowest value), the price field and the Ação/FII pill on top, then **one column per method** (Bazin, Graham, Gordon; FII only Bazin) with its own fields and its result and margin at the foot (`MethodOutcome`), then the checklist. Three methods: **Bazin** (`dividends in 12 months ÷ minimum yield`), **Graham** (`√(22.5 × LPA × VPA)`, no result with a loss or negative equity) and **Gordon** (`D1 ÷ (k − g)` with `D1 = dividends × (1 + g)`, needs k > g). Each gives its **margin of safety** `(value − price) ÷ value` and the **upside** `value ÷ price − 1`; the headline is the lowest valid value (the conservative reading). A pill picks **Ação** or **FII** (not stored): for a FII only Bazin is calculated (`METHODS_BY_ASSET`; Graham needs earnings per share and Gordon steadily growing dividends, which a fund has neither; this is general knowledge, not from the brapi page), the labels say "cota" and "rendimentos por cota" (sum of the 12 payments) and the headline is the Bazin ceiling. Under the calculator, **"O que verificar"** (`price-ceiling-checklist.tsx`, open `<details>`, text in `lib/price-ceiling/checklist.ts`, fixed content, not data) lists what to check before buying in each mode: for a stock, price (P/L, P/VP, EV/EBITDA), quality (ROE, net margin, earnings vs free cash flow), debt (net debt/EBITDA, net debt/equity), dividends (payout, history) and governance/sector; for a FII, the common ones (P/VP, yield and its regularity, liquidity, diversification, fees) plus brick (financial vacancy, tenants and contracts, defaults) and paper (index and spread, LTV, debtors, co-obligation). It comes from a web search on 2026-12-15 (brokers, B3 Bora Investir, investing blogs; sources linked at the bottom): the numbers are the shortcuts those sources quote, **not rules**, and the text says so. Change a threshold there with a source, not from memory. Each indicator has a **"passou" checkbox** (`ToggleCheck`) and a bar counts them (`readChecklist`, tested: none / low / half ≥50% / most ≥75% / all; the cuts are the app's own convention, not research, and the card says the count has no weights and is not a recommendation). In FII mode a Tijolo / Papel pill picks which kind's group counts (`ChecklistGroup.kind`; a fund is one or the other). The marks live in the component's state only: **not stored**, gone on reload, kept when switching between Ação and FII; "Limpar marcas" clears them. Storing them per ticker was not asked for and would be new data (schema, backup). The percentages start at the brapi example's 6% / 12% / 5%; the money fields start empty. LPA and VPA are typed as signed decimals (not the digit mask) so a loss can be entered. The card says it is a simulation, not a recommendation, and lists the known limits (growth companies, cyclicals, banks, one-off dividends). No price is prefilled from the quotes on purpose: the dividends per share would still be typed (the free brapi plan has none).
- `freedom-card.tsx` (`freedom`, "Viver de renda", owner's request, 2026-12-15; `services/financial-freedom.service.ts`, tested): how much has to be invested for the **current standard of living** (owner's request, 2026-12-16: the calendar month's fixed expenses and the installments that go on after it (`getContinuingInstallments`: one in its last installment is not a cost to sustain) plus the average of one-offs; `getCurrentStandard`, no level pill) to be paid by the return alone, and how much of that already exists. Computed, never stored, no brapi call beyond the quotes the page already asks. Target = `monthly × 12 ÷ withdrawal rate` (the 4% rule is 25× the year's spending); the rate is a three-option `SegmentedControl` of the card's state (**4%** default, 5%, 6% a year, already net of inflation; 5–6% lean on Brazil's high real Tesouro IPCA+ rate lasting), reset on reload, with a sentence saying what each means. The base is net worth **today**: assets at quote plus the CDI savings of the calendar month (`market.value + savingsToday`, the hero's figure). Shows the target, the bar (marks at 25/50/75%, stops at 100%, the number doesn't), what is missing, and what today's net worth would pay a month at that rate. Without any expense it asks to register them in the dashboard. It is not a recommendation (the card says so) and leaves out tax on sales and a margin for health and surprises. Research behind it (2026-12-15): Brazilian guides (Bora Investir/B3, Seu Dinheiro, Suno, Guardar Dinheiro) and FIRE calculators (ChooseFI, NerdWallet, Snowball). Not built, on purpose: Coast FIRE. **Levels and time** (owner's request, 2026-12-15, after a web search of FIRE calculators; `getTimeToGoal`, tested): the **level pill was removed on 2026-12-16** (the target is always the current standard; the one-off average covers the last 6 months up to the calendar month, `averageSingleTotal`); don't bring it back. "Em quanto tempo" estimates the months to the target with the **average monthly purchase of assets over the last 12 months** (`summarizeContributions(...).average`; savings deposits aren't in it) and a real return picked in a pill (3%, **5%**, 7% a year above inflation, not stored): it solves `NW·g^n + C·(g^n−1)/r = target`, in today's money, constant contribution; beyond 80 years it says "mais de 80 anos"; with no net worth and no purchases it asks to register some. It is an estimate under assumptions the card states. Coast FIRE, Barista and an "aporte necessário para N anos" were left out on purpose. **Redone 2026-12-16** (owner's request, design `Cartões repensados`; `freedom-year.tsx`, `freedom-ladder.tsx`, `getCoveredDays`, `getFreedomLadder`, `getBiggestBillInsight`, tested): the headline is how many **days of the year** the return already pays (365-day grid of 364 squares, `FREEDOM_YEAR_DAYS`), then "Conta por conta": the target as a ladder of the month's bills, smallest first, each step adding its bill to the ones below; **only 5 steps show** (owner's request, 2026-12-16: from the current one on, filled with reached ones near the end), with a line counting the later ones (current step with progress bar and arrival month, others "~N anos"; the bills come from `fixedBills` and `installmentBills`, plus the single-expense average as one bill), a note when one bill is over half the target, and the assumptions as chips (saque, retorno, aporte) with an "Ajustar" button that opens the rate and return pills (state, not stored). The old target-in-reais headline and "Em quanto tempo" block were replaced by these. The "Próximos passos" list was added and then **removed** (owner's request, 2026-12-15); don't bring it back.
- **2026-12-16: the "Evolução até a meta" section was removed from "Viver de renda" (owner's request; the ladder's progress bar replaces it; don't bring it back). `WealthSection` now only shows, without a target, when there are no fixed expenses.** `wealth-card.tsx` (`WealthSection`, "Evolução", formerly inside "Viver de renda", `services/wealth-history.service.ts`, owner's request 2026-12-09): 12 months up to the selected month, assets **at cost** (dated operations) plus the estimated CDI savings, `mini-bars.tsx`. The app **doesn't keep past quotes**, so this shows how much was put in, not how much it was worth (the card says so); real value over time would need a monthly snapshot table (new SQL, backup and `replace_data`), which was not built.
- `assets-card.tsx` + `asset-table.tsx` + `reserve-group.tsx` ("Ativos"): the position list is a **table** from a card width of `@3xl` (asset, quantity × average price, value, result with pill, and a −50% / 0 / +50% bar; the bar replaces the old "Quanto cada ativo andou" card), and the compact two-line row below that. Each class heading has a chevron button beside its name that folds the class's positions away (owner's request, 2026-12-09; state in `AssetsCard`, **not stored**, everything opens again on reload; the button and the animation are `fold.tsx` (`FoldButton`, `FoldPanel`: a `grid-template-rows` 0fr→1fr transition plus a fade, `inert` while folded — `interpolate-size` was left out because only Chrome supports it), also used by the payments list of "Proventos" under a "Pagamentos do mês" heading (its footnote folds with it); the heading's share and total stay). Groups show their share of the **whole net worth**; the savings are **one band** under the list (total and the month's yield, as in the design; no share), which opens the edit form, or the list of values when there is more than one. The footnote carries the quotes' reference date and which prices were typed.
- **2026-12-16** (owner's request): "Proventos" and "Viver de renda" always have the same height (both `lg:self-stretch`, side by side). The coverage box is back, in the card's foot (`passive-coverage.tsx`, `fixedMonthly` of the selected month): "Os proventos já recebidos cobrem" / big % / "dos fixos, na média do mês", and the list's footnote (data-com, gross values) now lives inside it. **Two coverage numbers on purpose** (decided 2026-12-20 after a UX review): this box is cash already received against the fixed expenses; the headline of "Viver de renda" is what the whole net worth would sustain at the chosen withdrawal rate against the whole standard of living ("Sacando 4% ao ano, seu patrimônio já paga", and its footnote says it isn't what comes in today). They answer different questions, so both stay, each naming its base; don't word them alike again. In "Viver de renda" the assumptions chips and "Ajustar" are one full-width line under both columns.
- `dividends-card.tsx` (`div`, "Proventos"): the month's total with a received / to-receive bar, the payments (compact two-line rows, owner's request: smaller, not bigger; first line ticker, status pill (paid or "cai dd/mm") and amount, second line the calculation; the record date is in the footnote when it is the same for all, otherwise on each row), "Últimos 12 meses" and the coverage box. `wealth-card.tsx` uses the small bar chart `mini-bars.tsx`: no axis, drag or hover reads into a fixed line beside the title, columns are buttons.
- **Fold button on whole cards** (owner's request, 2026-12-16; **removed from "Viver de renda", "Preço teto" and "Para estudar" the same day, owner's request: they are always open, don't bring the button back**): only "Limites" keeps the round chevron of `fold.tsx` (`FoldButton`) in the header; it folds everything below the title (`FoldableBody`; state in the card, **not stored**, **it starts folded** and folds again on reload). **Limits layout, redone 2026-12-16** (owner's request, design `Cartões repensados`; `limits-plan.tsx`, `limits-ruler.tsx`, `services/contribution-plan.service.ts`, tested): (1) "Próximo aporte": the biggest contribution among the limits outside their range (it dilutes the others), where it goes (international when its floor is out or the reserve would break it, otherwise any destination without a cap) and a note that the reserve is apart. **The amount shown is the calendar month's "Investir para longe" slice** of "O que fazer com a sobra" (owner's request, 2026-12-17; `month-surplus.service.ts`): the card says how many limits it meets and, when the biggest limit asks for more, that amount and the months at this pace; with no invest slice (shortfall or early reserve stage) it shows what the limits ask and says so, and without a known salary just what they ask. Below it, **"Para estudar: cabe em R$ X"** (owner's request, 2026-12-17; `study-combos.tsx`, `study-combo.service.ts`, tested): up to four combos (stock+ETF, FII+ETF, stock+FII, all three) from the latest research, in whole units within the invest slice, stocks and FIIs only below their ceiling, with a warning when the purchase would pass a class or single-asset cap; "Outras opções" rotates the candidates (state, not stored). A chevron beside the title folds the section (**starts folded**, owner's request; not stored). Fixed income is left out (no unit price), and the prices are the research's, not quotes; (2) "Quanto falta ou sobra em cada limite": only the limits that are outside, one ruler each, **centred on its own limit** (0 to 2× the limit, allowed band shaded, amber gap and dot, signed deviation in pp or months), farthest first; (3) "Dentro": the met limits as chips, gold named at the right. The old tiles and per-row "Sem vender" sentences are gone (the box says it once).
- **Portfolio limits** (`limits-card.tsx`, its own card "Limites", owner's request 2026-12-07; `getAllocationChecks`, computed in the view; owner's own rules, fixed in
  `ALLOCATION_LIMITS`, not a setting; revised 2026-12-10 at the owner's request, after an AI review): stocks ≤ 30% (a cap, not a target), FIIs ≤ 15%
  (cap on new contributions for this phase), international ≥ 10% (ETFs count as international here, owner's request 2026-12-07, **except gold**:
  `GOLD_TICKERS` in `asset.service.ts`, today `GOLD11`, stays out of the floor and is named under its row with its share,
  `AllocationCheck.excluded`), each single stock ≤ 5%, each single FII ≤ 5%, crypto (all coins together) ≤ 2% (temporary cap).
  **No limit is a reason to sell** (same request): over a cap, stop buying and let contributions elsewhere dilute it; the
  international floor is a contribution goal. Shares are of the **whole net worth** (owner's request, 2026-12-07): the assets'
  value (Treasury included) **plus the CDI savings of the calendar month** (`savings` argument of
  `getAllocationChecks`; the savings belong to no class, they only enlarge the base). Without any open position there
  is nothing to measure, savings alone don't show the limits. The concentration note below still uses the assets only.
  A cap with none of that class counts as met, the international floor does not. A row outside its limit says so in
  words (colour only reinforces), names the single assets over the cap and says how much is missing, in reais, **only
  as a contribution** (`AllocationFix.contribute`; the old "move/sell" amount was removed on 2026-12-10): for a cap,
  "Sem vender: pare de comprar X e aporte R$ Y" in destinations without a cap (reserve, Treasury, international), so one
  fix doesn't break another limit; when contributing to reserve or Treasury would push international below the floor
  (`reserveBreaksFloor`), it says to contribute to international. For the floor, how much to buy of the class. In the
  per-asset rows the contribution is the biggest one's (it solves all). Comparisons have a floating point tolerance, fix amounts
  round **up** to the cent, and a share outside its limit is rounded away from it (`formatLimitShare`: never "30%" over
  a 30% cap). The card warns about assets counted at average price and typed prices older than 30 days
  (`getOutdatedPrices`), and shows "Conferindo preços" instead of the verdict during the first quote fetch. The bars'
  scale never passes 100%. **Reserve floor** (owner's request 2026-12-09; `getReserveCheck` and `RESERVE_FLOOR_MONTHS` in `overview.service.ts`): the first row of the card, not a share of net worth but **months of fixed expenses plus the month's installments** (owner's request, 2026-12-10: installments count while they exist, so the floor drops when they end; `ReserveCheck.monthly`, `withInstallments`) the CDI savings cover, minimum 6 (the usual rule for variable income is 6 to 12; 3 to 6 is for steady income). It uses the same `getReserve` as the dashboard's "Reserva" (its `commitmentMonthly`), with its own scale, and counts in the "N fora do limite" pill. The dashboard's "Reserva" card and the surplus stages still count fixed expenses only. It is not drawn without fixed expenses. It feeds the analysis file. Changing a limit means changing that table and its tests.
- Concentration note (`ConcentrationNote` in `assets-card.tsx`, `getConcentration`): a quiet line when one non-Treasury
  position is 30% or more of the assets' value, and only with 4+ positions (3 equal ones are already 33% each).

Rules: one y-axis per chart (income shares the money axis). Colour meaning is fixed: `accent` (dark green) = fixed,
`parcel` (mid green) = installments, `single` (periwinkle) = one-off expenses, `ink` = income. Surplus/shortfall (always
with sign, direction or icon too) uses `good` for **text**, `surplus` for strokes, `lime` for fills (text on lime is
`text-on-lime`) and `bad` (amber) for shortfall. The greens are the owner's design and are **close on purpose**: the
`dataviz` validator flags dark-theme parcel/surplus and the two palest slices as hard to tell apart, and lime and mid
green as low contrast on white. So colour never carries meaning alone here: keep the 2px gaps between stacked fills,
written values and a legend (or a readout that works as one) whenever there are two or more series. `single` is not in
the design (it has no one-off expenses); it was chosen to stand apart from the greens. Revalidate if you change them.
Axis/month labels come from `chart-parts.tsx` (a year only goes under a named month, never touching the previous one).

## Landing page

`/` (owner's request, 2026-12-19; their design `Landing page · Rumo` was only a starting point, and they left the
content and layout to us, following the structure of https://www.visaomercado.com/): `app/page.tsx` →
`app/_landing/landing-page.tsx`. Public, for signed-out visitors only (the proxy sends a signed-in user to their mode's home; without a session cookie it doesn't even ask Supabase), and it reads **no data**:
every number and name in its previews is made up, fixed in the components and `landing-data.ts`. It is drawn with the
app's tokens (both themes, plus a `ThemeToggle` in its header); the two dark bands use `--deep` and `--deep-strong`, and
amber on them is `--on-deep-warn`. It sits outside `AppFrame` (own header, no dock, full-width bands). Sections, in
order: header (section links from `lg`, "Entrar", "Começar grátis" from `sm`), hero with the panel preview, "Você se
reconhece?" (pain cards, each opening with a small mock of the mess), **"Como funciona"**, which *is* the simulator
(`simulator-section.tsx`, `#simular`: hourly rate, hours a day, days a week and bills → surplus, the formula written
out, the worked day the bills are covered, a cumulative chart; maths in `services/landing-simulator.service.ts`, tested,
a month of 52/12 weeks, never the real calendar; the old three-step cards were folded into it), "Tudo num painel" (five
cards in `.landing-bento`, `globals.css`, two rows from `lg`; each card is a question and its answer), **"Modo Casa"**
(`house-section.tsx`, `#casa`: the half-each split and the receipt photo read by AI, saying it can misread a crumpled note and is checked before saving;
first person pink, second green, as on `/house`), "Quando sobrar" (investments), "Planos" (Grátis / Rumo+), "Dúvidas",
the final call, the footer with the "not advice" line, and on phones a glass bar with "Começar grátis" once the hero
button scrolls away (`sticky-cta.tsx`). **There is no sign-up or billing**: every "começar"/"criar conta"/"testar" link
goes to `/login` (`START_HREF` in `landing-ui.tsx`), which sends a signed-in user to their home. Copy about features must
match what the app does (national holidays are not workdays, the surplus split uses `SURPLUS_BUCKET_LABELS`).

## Layout and visual design

- The look follows the owner's design file (`Rumo.html`, green version): white or near-black green surfaces straight on the page
  background (no frame behind the cards: removed at the owner's request, 2026-12-07), a lime accent for primary actions, large rounded cards, pill
  controls, big tight numbers. The design defaults to light; the theme button only toggles light and dark (owner's request: no "system" option), starting from the system's theme until a choice is stored.
- **Board** (owner's request, 2026-12-07: no frame behind the cards, a different arrangement
  per screen size; the width limit is in "Page width" below): each page is one grid of **named areas** (`lib/board.ts`: `BOARD_CLASS` + `getBoardStyle`). A page
  has a `BOARD` constant with one list of rows per size, written as `"card:columns"` (12 columns from `lg`, 2 on tablet,
  1 on phone; a name repeated in the rows below is a tall card), and every card carries `[grid-area:name]`: no
  `order-*`, no column stacks, no `col-span-*`. The view passes the set of cards that exist now and the board redoes
  each size without the missing ones (a row of only missing cards goes away, the space of a missing card goes to a
  neighbour as long as every area stays a rectangle, otherwise the cards stack in one column). The sizes: phone
  (<640, one column, order of use), tablet (640–1023, 2 columns), laptop (1024–1535), and wide (`2xl`, 1536+). The
  dashboard is the exception (2026-12-08): it uses `LATE_TABLET_BOARD_CLASS`, one column up to 799px and two from 800px,
  because half a screen narrower than that cuts the calendar's day values and the expense names. There
  is no ultrawide size: the content stops at 1620px. Dashboard areas: `hero today salary calendar expenses weight installments reserve forecast surplus` (no balanced-columns body: the redesign of 2026-12-08 follows the owner's `Rumo — Painel` file, with the month title as a row above the board); `/investments`:
  `head hero work stats assets div limits freedom evolution ceiling` (no balanced-columns body, see its section); `/workout`: `head hero week stats session volume records loads measures training posture guide`. A new card needs a name in every size
  of its page's `BOARD` and a line in the view's `present` set (inside `showRest` if it is below the first ones). Rows
  stretch to the tallest card, so pair cards of similar height, or cap the long one and let its content scroll. The old
  balanced CSS columns are gone. When changing a board, check 1920, 1440, 1100, 1024, 820, 768, 640, 390 and 360 px
  (the owner's smallest screen is 360px; narrower ones are not a target). Short labels wrap instead of being cut with
  an ellipsis.
- **Shared chrome lives in `app/layout.tsx`, mounted once** (through `components/layout/app-frame.tsx`, `AppFrame`, which
  leaves the landing page `/` out of it) (owner's request: what is the same on every page is not
  drawn again per page). The header (`components/layout/header.tsx`, `AppHeader`; hidden on `/login`) and the phone
  dock (`components/layout/mobile-dock.tsx`, `AppDock`) stay mounted across navigations. A page tells the header its add
  action with `usePageChrome`
  (`components/layout/page-chrome.tsx`), passing a memoised object (`onAdd` from `useCallback`), or `null` while its
  data isn't ready. Don't render a header or dock inside a page
  again; anything else shared by both pages goes in the layout the same way. Load errors are
  `data-status.tsx` (`DataError`).
- **Loading shows skeletons**, not a spinner (owner's request, 2026-12-08): `dashboard-skeleton.tsx`,
  `investments-skeleton.tsx` and `workout-skeleton.tsx`, built from `components/ui/skeleton.tsx`. Each uses the page's
  own board (`board-layout.ts`, beside the view: `DASHBOARD_BOARD`, `INVESTMENTS_BOARD`, `WORKOUT_BOARD`, which is
  where the layouts called `BOARD` in this file live) and is also the `Suspense` fallback in `page.tsx`, so it is in
  the first HTML. A new or moved card needs its outline in the skeleton too.
- **Header** (from the owner's design files, 2026-12-08, **in the app's own colours**, not the design's; owner's request):
  logo on the left, page pills in the middle (a `1fr auto 1fr` grid, so they are centred on the page and not between
  the logo and the buttons, which have different widths), then one add button and the account menu. The button reads "Novo
  lançamento" on every page ("Novo" below `lg`, also on phones, where the page pills moved to the bottom bar and the header only holds the logo, this
  button and the account menu); `addLabel` is its `title`. It is **always drawn**: with no page action registered (loading, first visit to a page) it is disabled
  but looks the same, so the header doesn't blink. There is no second header button: the old "Lançar hoje" one is not in the design, and the card of
  the same name is in the dashboard's first row.
  **Floating page menu** (owner's request, 2026-12-09; `floating-page-nav.tsx`, mounted by `AppHeader`): the header's
  page pills "become" floating: when they reach the top of the window (12px) a `.glass` copy takes their exact place and
  stays pinned there while the header's own pills fade out (`data-nav-floating` on the header, `globals.css`); scrolling
  back up reverses it, so the two are never both visible. The copy stays mounted and is `inert` while hidden. Its
  inner menu lands exactly on the header's (the glass frame is offset, no slide on entry), and every `PageNav` shares the
  pending click, so the pills move together. It
  replaced the floating month selector.
- **Pill choices** (page nav, `SegmentedControl` and the phone dock; the thumb is placed by `place-pill.ts`) share one look in `components/ui/pill-styles.ts`: a `bg-surface`
  track with a border, 44px options, the chosen one a solid `ink` pill with `on-ink` text. Same letter weight chosen or
  not, so the width doesn't change and the pill slides instead of jumping. New pill selectors use `SegmentedControl`.
  With `compact` (the seven categories of "Novo ativo") the options are a grid of four per row, and the thumb moves
  between rows too (owner's request, 2026-12-08: in one row they didn't fit the side panel).
- The forms of the other pages open in a side panel (`components/ui/sheet.tsx`, full width on phones). It
  is not a modal `<dialog>` on purpose: that would cover the toasts.
- The scroll inside every `Sheet` is the app's `.scroll-pill` (6px pill, `surplus` thumb on a `raised` track). In the modal
  variant `.scroll-pill-modal` (`globals.css`) pulls the bar 24px in from the rounded corners and 3px off the edge.
- **Configurações** (owner's request, 2026-12-09) uses the same `Sheet variant="modal"` as the expense form: three cards
  (`settings-section.tsx`: round icon chip, title, one sentence) for Salário, Investimentos and Seus dados. From `lg` the
  window opens wide (`Sheet size="xl"`, 1120px): Salário and Investimentos **side by side** on top and "Seus dados" across
  the full width below ("Análise com IA", also full width, sits between them), its four blocks (tiles) in two columns from 42rem of card width (below `lg` everything stacks in
  the 600px window; each save button sits at the bottom of its card). The two rate forms follow the **card's** width (container
  queries): fields side by side from 28rem, show a green live line of what the number does (`SettingsPreview`, like
  the expense preview) and save from a button at the right (full width on phones); each saves alone and the window stays
  open. "Seus dados" is a list of `SettingsBlock`s (title, sentence, buttons): backup, spreadsheets, AI analysis, workout.
- **New and edit expense** (owner's request, 2026-12-09, from their `Novo gasto` design pictures; `expense-sheet.tsx` +
  `expense-form.tsx`) use `Sheet variant="modal"`: a centred window (600px) from `sm`, a bottom sheet on phones with a grab
  handle (dragging it down 96px closes, like the X and Esc). Type: `choice-cards.tsx` (icon + "Repete todo mês" and so on)
  from `sm`, the usual pill `SegmentedControl` below it. On phones the amount is the first field and big (the code order is the
  desktop's, name first; `order-first` does it). `expense-impact.tsx` is the preview: the month's **sobra prevista** before →
  after (struck-through old value, signed pill), the ruler with the expense inside (hatched past the income) from `sm`, and
  the "repete / última parcela" sentence; without a known salary it compares the month's expenses instead. It reads the
  month from the store and the form passes only the change (`delta`: the new month's amount minus the old one when editing).
  There is **no "vence dia" field**: the due date is the app's rule (the 10th of the next month), shown in the subtitle.
- **Investment modals** (owner's request, 2026-12-09, from their pictures for the phone and the laptop): "Novo ativo",
  "Anotar provento", the asset's panel and "Editar valor" of the savings use `Sheet variant="modal"` too (`badge`,
  `subtitleOnPhone` and `size="lg"` (720px, the asset's) were added to it for these). The footer is `form-actions.tsx`
  (like the expense's: on phones one big button and the destructive action as a plain line under it; from `sm`, "Cancelar"
  / "Fechar" and the main button on the right, the destructive one on the left). Each form ends in a **preview of what it
  changes**, computed and never stored, in the same `lime-soft` box as `expense-impact.tsx` (a one-line strip on phones):
  - **Novo ativo** (`asset-form.tsx`): `asset-type-picker.tsx`, seven icon tiles four per row (icons in `asset-icons.ts`,
    one per class; Reserva swaps the fields for `investment-form.tsx`). On phones the purchase total is the big number at
    the top. `purchase-preview.tsx`: net worth before → after (`previewWealth`), the "onde está o dinheiro" bar with the
    purchase as a hatched slice of its class (`.hatch-new`, surface stripes over the slice colour) and the class's new
    weight. The view passes `wealth` (class values + savings of the calendar month).
  - **Anotar provento** (`dividend-form.tsx`): assets as wrapping chips (`asset-chips.tsx`, a check where the month
    already has a typed value), the amount big on phones, and "A brapi previa 30 × R$ 0,095 = R$ 2,85" with a "Usar esse
    valor" button (`getFetchedDividend`: brapi's figure **ignoring** what was typed, so it is still shown after typing).
    Below, the month's total with the typed value hatched; it needs the month's payments and the brapi events from the card.
  - **Ativo** (`asset-details.tsx` + `position-summary.tsx`, `operation-history.tsx`, `new-operation-form.tsx`,
    `manual-price-form.tsx`): the title is the ticker with the class badge (`class-badge.tsx`) and the quote's name under
    it. Four figures on phones, six from `sm`. "Compras e vendas" is a closed `<details>`. `operation-type-picker.tsx`
    (Compra / Venda) and the price field **starts at today's price**. `operation-preview.tsx` (`previewOperation`): a buy
    shows the average price before → after, units and how the result changes at today's price; a sale shows the position
    left and the realized result against the average price **of the sale's date**; a sale past what was held then is
    refused in words. "Excluir o ativo e o histórico" is in this form's footer.
- **Toasts** (`components/feedback/toaster.tsx`, sonner in `unstyled` mode; owner's request, 2026-12-09): bottom **right**
  (aligned with the page's side margin; the owner tried centre and went back; on phones full width above the dock). Drawn like the cards: `bg-surface`, 1px
  `border-line`, 20px radius, `shadow-pop`, an icon in a round chip (lime-soft/`good` for success, `bad` for error and
  warning, `raised` for the rest) and the "Desfazer" action as an `ink` pill. Styling lives in `TOAST_CLASS_NAMES`; tokens only.
- On phones (below `sm`) `mobile-dock.tsx` is a fixed bottom bar that holds **the header's page links** (owner's request,
  2026-12-15): Painel · Investimentos · Treino, the same `PageNav` as the header (`isDock`: buttons share the width, label
  under the icon), carrying `?month` across. It replaced the old dock of per-page shortcuts that scrolled to cards
  (`useActiveSection`, `DockShortcuts`, `shortcuts` in `PageChrome`, the "Hoje" shortcut): **don't bring them back**. The
  header's own page pills and the floating page menu are hidden below `sm`, and the header's add button is drawn on
  phones too ("Novo"), since the dock no longer has a `+`. `main` and the toaster leave room for the bar. It looks like the
  header's pills, but **narrow and centred** (17.5rem, or the window minus 1rem a side) and in translucent glass like
  iOS's liquid glass (owner's request, 2026-12-15): `.glass-dock` in `globals.css` (strong 24px blur, light edges instead
  of a border, soft shadow; solid `--surface` without `backdrop-filter` or with reduced transparency), over `--dock-bg` (72% since
  2026-12-23: thinner, the names vanished over the dark cards) with idle names in `ink`, not `muted`, plus one `ink`
  pill that slides to the current page. `.glass` stays on the floating page menu and the rest timer.
- **First paint on the phone**: only the hero, "Lançar hoje", calendar and salary render at first; the other cards follow right
  after it (`use-after-first-paint.ts`, ~25% lower LCP on a throttled phone). New cards below the top row go inside that
  `showRest` block.
- `/investments` and `/workout` use the same board (see above); `/investments` has its own layout (see its section; its cards
  below the top rows load after the first paint). Without assets the cards that need them disappear and "Evolução" and
  the dark card stay if there is saved money; with nothing at all, only the hero and "Ativos". "Novo ativo" is in the header
  and in the dock.
- Page width: **max 1620px**, centred (owner's request, 2026-12-16, to use more of the sides; it was 1440px). The wrapper is inside
  `main` in `AppFrame` (`components/layout/app-frame.tsx`, rendered by `app/layout.tsx`) and holds the header and the page; `main` keeps the side padding
  (`clamp(16px, 2vw, 48px)`). The floating page menu, dock and side panel are fixed to the window and don't follow it.
- **Sizes**: card padding 20px on phones to 28px (hero up to 52px), radius 24px, card title 15px (the dashboard's use `CardHeader variant="panel"`: 18–20px semibold in `text-ink` (17px from 1024 to 1279px, where cards go three per row), icon kept, aside in `text-muted`; the other pages still use the default), body 13–15px,
  headline numbers 23–68px, nothing under 10px. Buttons are 44px pills; visual controls may be smaller, but extend
  their touch area (see `ToggleCheck`). Inputs stay at 16px (smaller makes iOS zoom).
- **Cards are flat**: 1px `border-line`, no shadow, no idle motion. A floating look (soft shadow plus a slow 4px bob on `translate`) was tried on 2026-12-07 and removed at the owner's request: the bob made the text look blurry (subpixel positions). Don't bring it back. `CardHeader` is an icon + muted title with an optional `aside`
  ("de novembro") and actions.
- **Hero surface** (owner's request, 2026-12-09): the card that opens each page (`month-hero`, `investments-hero`,
  `workout-hero`) carries `.hero-surface` (`globals.css`): a static mesh of glows (lime top right, teal bottom left, mid
  green at the base) over a soft gradient, plus a dot grid that fades from the top-right corner (`::before`, masked).
  Tokens only, so it follows both themes; no motion (cards stay still). It replaced `HERO_GLOW` (lime glow + rings).
- Font: **Fustat** only (the same as abacatepay.com, owner's request, 2026-12-15; replaced Geist). `.display` for big numbers and titles, `.money` for amounts in rows, `.eyebrow` for small
  uppercase labels. Headline amounts use `components/ui/big-money.tsx` (small "R$" and cents).
- Row content follows the **card's** width (container queries in the expense list), not the viewport's. Tapping an
  expense row edits it; the hover edit/remove buttons exist only for mouse on a card at least 28rem wide
  (`row-actions.tsx`), so the edit form also offers "Remover a partir de <mês>".
- **Motion**: every `transition-*` uses the 220ms ease-out-expo set in `globals.css` (`--default-transition-*`).
  Cards rise in (`animate-rise`, in `Card`); there is deliberately no page-wide fade (`template.tsx`): a page change
  swaps content, it doesn't look like a reload. The dark pill of the page switch is one element in the
  persistent header that slides with a CSS transition: it starts on click, before the new page arrives, and follows
  the URL for the back button and the logo (`page-nav.tsx`; until it measures, the current link draws its own pill,
  see `[data-page-nav]` in `globals.css`). The first in-app navigation sets `data-nav="soft"` on `<html>`, which turns off the cards' and rows' entrance so a page change swaps content instead of looking like a reload. Anything drawn
  with a size from data (bars, bands, ruler segments, calendar fill) carries `motion-size` so it grows to the new value
  when the month changes. `BigMoney` counts up to a new value (`use-tweened-number.ts`); readouts that follow the
  finger pass `instant`. The side panel plays an exit animation when closed by the X, Esc or the backdrop (a form that
  closes itself after saving still closes at once). The theme switch uses the View Transitions API (`setThemePreference`): from the `ThemeToggle` button (owner's request, 2026-12-21) the new theme is revealed in a **circle that grows from the button's centre** (`theme-reveal` class + a `clip-path` animation on `::view-transition-new(root)`, `globals.css`); without an origin point it cross-dissolves, and a temporary `theme-fade` class on `<html>` is the fallback without the API. `prefers-reduced-motion` turns it all off; keep it that way.
- Light gamification: the payment trail and its confetti, and the work tiles on `/investments`. Copy is pt-BR, sentence case.
- **Dark mode.** Every colour is a CSS variable in `app/globals.css`, redefined under
  `@media (prefers-color-scheme: dark) :root:not([data-theme="light"])` and again under `:root[data-theme="dark"]` —
  keep both blocks in sync. Use tokens, never `text-white`/`bg-white`/hex in components; text on `bg-ink` is
  `text-on-ink`. Preference lives in `lib/theme.ts` (`rumo:theme`, not in the backup).
- `text-faint` still passes 4.5:1, so it may carry secondary information (notes, axis labels); body text uses
  `text-muted`.

## Conventions

- **URLs are always in English** (owner's request): routes, query parameters and route handlers. The UI copy stays pt-BR.
- Path alias `@/*` → repo root.
- Keep the `actions / services / repositories / types / schemas` split. The rules by area (layers, data layer, database, UI, security, TypeScript) live in `.claude/rules/` and load by path; `eslint.config.mjs` enforces the layer boundaries.
- `eslint.config.mjs` enforces: no `any`, no `enum`, no non-null `!`, no `React.FC`, consistent type imports. Fix the
  code, not the rule.
- Validation is zod-first; form schemas (masked strings) are separate from the numeric schemas.
- Reuse `components/ui/*` instead of introducing new primitives. **No native browser controls** (owner's request):
  dates use `date-picker.tsx` (value `"YYYY-MM-DD"`, controlled: with react-hook-form use `useController`), lists use
  `select.tsx`, and questions before something irreversible use `confirmAction()` from `confirm-dialog.tsx` (promise
  based, `<ConfirmHost />` mounted once in `app/layout.tsx`) instead of `window.confirm`. The date picker and the select
  share `use-anchored-popover.ts` (fixed, portalled to `body`, so the side panel's scroll doesn't clip it); inside it
  they stop `keydown` from bubbling so Esc and Tab don't reach the sheet. Scrollbars are thin and themed in
  `globals.css`. The file picker stays native, hidden behind a button.
- The README screenshots (`docs/screenshots/`) use made-up data; never capture real data.
