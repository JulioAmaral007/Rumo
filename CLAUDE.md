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
**email and password login** (Supabase Auth, `/login`) with **sign-up** (`/signup`) and an **onboarding**
(`/onboarding`) where a new account picks **Pessoal** (the pages above) or **Casa** (only the shared household page,
`/house`, `app/house/`, owner's request, 2026-12-16). `/` is a public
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
`supabase/add-workout.sql` **before** the new version opens, and then `replace-data.sql` again. A database created before the logged sets, exercise notes and editable workout sheets needs `supabase/add-workout-sets.sql` **before** the new version opens (without the columns **no account loads its data**), and then `replace-data.sql` and `add-app-data.sql` again; it keeps the old records, each one read as a single set. A database created before the buy suggestions needs `supabase/add-suggestions.sql` **before** the new version opens (without the table the data doesn't load), and then `replace-data.sql` again. A database created before the house page needs `supabase/add-house.sql` **before** the new version opens (without the tables no account loads its data), and then `replace-data.sql` again. A database created before the receipts needs `supabase/add-house-receipts.sql` **before** the new version opens (without the table the house data doesn't load), and then `replace-data.sql` again. A database created before the receipt photos needs `supabase/add-receipt-photos.sql` (the access key becomes optional; safe to repeat) before a note without a key is saved. `supabase/add-app-data.sql` (new and existing databases, after every other script; safe to repeat) creates `get_app_data`, which loads the whole account in one request; without it the app still works, with one request per table (14), so run it again whenever a table or a loaded column changes. A database created before the salary cycle settings needs `supabase/add-pay-cycle.sql` **before** the new version opens (without the column the data doesn't load), and then `replace-data.sql` and `add-app-data.sql` again. `supabase/add-house-link.sql` (new and existing databases; safe to repeat; run it **before** `add-app-data.sql`, which calls its `get_linked_house`; on a database that already has the app, run the new `add-app-data.sql` first, see "Auth") lets a personal account read and edit the house account; the link itself is one `insert` with the two emails (template at the end of the file; never commit the real ones). Until both run, the app works as before, without the house line. `supabase/add-price-history.sql` (existing databases; safe to repeat), then `replace-data.sql` and `add-app-data.sql` again, in that order, turns on saving each day's prices (`priceHistory`); until the three run, the app works as before, without saving them. `supabase/add-house-writes.sql` (existing databases; safe to repeat; alone, no other script after it) creates `set_house_paid` and `add_house_box_entry`, which save only what changed (see `house` in the domain model); until it runs the app works as before, resending the whole list. `supabase/merge-elevlat-history.sql` (run once, safe to repeat) folds the Monday lateral raise history (`cp-elevlat`) into `pu-elevlat`; until it runs, those old records are only hidden, not lost. `supabase/clear-before-december.sql` is a one-off clean-up (hours up to 25/11,
old expenses) for starting fresh in December 2026; it destroys data, so back up first.

## Auth

- Always on: the data needs a session (there used to be an `AUTH_ENABLED` switch).
- `proxy.ts` refreshes the session cookie and redirects: no session → `/login` (but `/`, `/login` and `/signup` open); session on those or on `/onboarding` → the mode's home
  (`HOME_BY_MODE`: `/home` or `/house`; owner's request, 2026-12-19: a signed-in user never sees the landing page).
  Without a Supabase session cookie (`sb-…-auth-token`) the landing page opens without asking Supabase; that cookie only
  saves the call, it never decides. It checks
  with `getClaims()`, never by just reading the cookie. Its matcher skips `assets/` (public files go there) and `api/` (each route checks the session and refreshes the cookie itself; going through the proxy too checked the token twice per call).
- Sign-in: `app/login/sign-in-form.tsx` → `actions/auth.actions.ts` → `services/auth.service.ts`
  (`signInWithPassword`), then a full page load of `/`, which the proxy turns into the account's home.
- **Sign-up** (owner's request, 2027-01-01; it replaced "accounts are made only in the Supabase dashboard"): `/signup`
  (`app/signup/`: email, password of 8+ typed twice). `authService.signUp` marks the user with
  `user_metadata.onboarding = "pending"`. With "Confirm email" on in Supabase there is no session yet: the screen asks
  to check the inbox, and the link returns through `app/auth/confirm/route.ts` (exchanges the code; opened in another
  browser it lands on `/login?notice=confirmed`). The dashboard needs **Allow new users to sign up** on and the
  `/auth/confirm` URL in the redirect allow list. **There is still no password reset screen.**
  **Every new account spends the owner's keys**: the brapi and AI daily limits are per account, not per app.
- **Pessoal or Casa** (`lib/app-mode.ts`): chosen **once, on `/onboarding`** (`app/onboarding/`), which only a new
  account sees (owner's request, 2027-01-01: the choice left the login screen; there is no `rumo-mode` cookie any more).
  It is saved in `user_metadata.mode` (then the session is refreshed, because the proxy reads it from the token), and no
  screen changes it afterwards. An account without it is **Pessoal** and skips onboarding; a house account made before
  sign-up needs `supabase/set-account-mode.sql` (one account, by email; then sign in again). The routing rules are
  `getRedirectPath`: while onboarding is pending every page goes there. It only hides screens, **it protects nothing**
  (users can edit their own metadata): the house is meant to be a **separate account** used by both people, so RLS keeps
  the owner's personal data away from it. On `/house` the header has no page menu or dock, the add button reads "Nova
  compra", and Configurações shows only the house settings and the backup.
- **A linked personal account opens the house without signing out** (owner's request, 2027-01-01): with a row in
  `house_links`, the account menu has "Casa" below "Configurações" (on `/house`, "Meu painel"; the logo goes back to the
  dashboard too). It sees **and edits** the house account's data (`lib/house-access.ts`: `getActiveHouse`; `house.repository.ts` writes with the house's `user_id`). The policies "linked account" in
  `add-house-link.sql` give that access through `linked_house_id()`; the house account still sees nothing of the
  personal one. The proxy lets a personal account into `/house` only when that function returns an id. Configurações
  there hides the backup (it would be the personal account's). Because RLS now shows both accounts' house rows,
  **every read of a house table must filter by `user_id`** (`get_app_data`, `fetchList`), and the backup uses
  `readOwnHouse()`. On a database that already has the app, run the new `add-app-data.sql` **before** the new
  `add-house-link.sql`.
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
    open positions plus the savings of the calendar month (estimated). It asks `/api/quotes` and `/api/prices` with the same URLs as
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
    aportes" is the calendar month's `getSurplusPlan` (the surplus column of "Para onde vai o salário", computed as `dashboard.tsx`
    does, in `analysis-prompt.ts`): its **invest** slice is what there is to contribute, the other
    slices are not (what goes to the reserve is a fixed expense, 2027-01-01); the contribution plan task uses that amount (and repeats it for the next months). Without a known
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
- The sign-in and sign-up forms have a show/hide button and a Caps Lock warning on the password (`password-field.tsx`). Wrong
  credentials mark both fields and put the cursor back in the password, selected; no connection has its own message.
- **The three entry screens** (`AUTH_PATHS`: no header or dock; redrawn 2027-01-01 from the owner's designs "Entrar ·
  claro" and "Entrar · escuro", which replaced the compass-and-rings showcase and the dot field) share `app/_auth/`:
  `auth-frame.tsx` covers the window with **the current month's salary map** (`lib/salary-map/`, drawn only in the
  browser), the form in a lime card on it and a bottom card (`auth-promo.tsx`: the headline, the month and the map's
  name).
  - **Sizes are the app pages' map cards** (owner's request, 2027-01-01: `MAP_SIDE_CARD_CLASS` and
    `MAP_BOTTOM_CARD_CLASS`, 372 × 588px starting at 160px, and 900px wide on the right, ending 24px above the foot,
    inside 1620px). They float from 1100px; below it the map is a window on top and the cards follow it. The card height
    is fixed from `xl`, so sign-up and onboarding use `isDense` to fit: check both when adding anything.
  - `auth-map.tsx` is only illustration (`aria-hidden`): one stop per thing the app follows (`auth-route.ts`), the flag
    at the end and the arrow, which **walks as the form is filled** (`useAuthTrip`, from the forms) and reaches the flag
    while sending. Onboarding's choice swaps the stops, the flag and the bottom card's text (Pessoal or Casa).
    `use-auth-camera.ts` keeps the route in the space the cards leave free.
  - Login and sign-up have "Início" (back to the landing page) beside the theme button; onboarding has "Sair". The design
    also drew a name field on sign-up: it was **left out**, since the app doesn't use a name anywhere.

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
- `dashboard.tsx` derives everything (month summary, forecast, balances, insights) in one `useMemo` and
  passes it down; cards don't read storage. The cards are wrapped in `memo` there, so picking a day or opening the
  panel only redraws what changed: a card gets everything by props (no clock or storage reads while rendering), and
  what it gets must be stable (`data`, `useCallback`; no inline objects or functions).
- The selected month is `?month=2026-11` (`use-selected-month.ts`). **The month selector at the top of the page is the
  only place that changes it, and every card follows it** (owner's request). It is `month-switcher.tsx` (December 2026
  designs: the month is the page's `h1`, followed by two round arrows), used by `month-heading.tsx` on the dashboard,
  `investments-header.tsx` and `house-header.tsx`; "Mês atual" shows beside it when away. The dashboard's map shows that
  month's pay cycle; forecast and installment reading start at it. Don't add arrows, "open month" buttons or clickable
  months elsewhere. A floating copy of the month (`sticky-month.tsx`, 2026-12-05) was **replaced at the owner's request
  by a floating page menu** (below): don't bring it back. The header's page links (`components/layout/page-nav.tsx`)
  carry `?month` across.
- **Bills are paid on the 10th of the following month** (credit card due date; `getDueDate`).
- **"Current month"** (the default page and "Mês atual"): on the **dashboard** it is the month of the **pay cycle today
  falls in** (`getPayMonth`; owner's request, 2026-12-26): once the cycle closes (the 25th by default) the page opens on
  the next month, where today is logged, and new expenses start there. Every other page uses the **calendar month**
  (`currentMonthKey`, `lib/month.ts`): the house follows the card invoice, investments today's savings, the workout the
  days. `useSelectedMonth(currentMonth)` takes the page's own and keeps it **out of the URL**, so only a month the person
  chose is carried by the page links. `isUnknown` (a past month without salary) still goes by the calendar.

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
  - `paidMonths` drives the paid checkmarks and the "N de M contas pagas" count.
  - Nothing is materialised per month: `getOccurrence(expense, month)` computes it.
- `rumo:income` — `{ hourlyRate, hoursPerDay, daily, hours, payCycle }` (defaults R$ 24 and 8h).
  - The user types **hours, not money**: two fields, morning and afternoon (`lib/hours.ts` parses them; stored as
    integer **minutes** in `hours[date] = { morning, afternoon }`). `daily[date]` is computed from them with the rate
    at save time and kept, so a rate change never rewrites logged days. Entries from before this have `daily` only;
    keep them readable. Both maps are written together (`saveDay`).
  - `daily[date]` = what was **actually earned** that day (one value per day, never a future day, except a planned day off, below); **0 = didn't work**.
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
    the recovery and the "dias úteis" counts; hours logged on it are extra). The day's form names
    the holiday. Fixed dates plus Good Friday; Carnival and Corpus Christi (optional days off), state and
    city holidays are not in the list.
  - **Planned days off** (owner's request, 2026-12-26; `services/time-off.service.ts`, `isTimeOff` in `income.service.ts`,
    tested): workdays from today on that won't be worked. **No new SQL:** the day is stored with value 0 and **no hours**
    (`hours[date]` absent), while "Não trabalhei" stores 0 **with** zero hours; keep that difference. A day off is treated
    like a holiday (`planned` 0: out of the plan, the forecast, the open days, the recovery and the "dias úteis" counts,
    also on `/investments`), and it isn't an entry (`earned`, `isUnknown`, the training weeks). Only workdays without an
    entry are marked, up to a year at a time; logging hours on one makes it a normal day again. The writes never touch a
    day that got hours on another device. Where: picking a coming workday on the lime card's date opens `future-day.tsx` in the
    lime card ("Marcar folga" / "Desmarcar folga"), and "Planejar folgas", at the foot of that card, opens `time-off-sheet.tsx`:
    a period, what it does to each month's forecast surplus before saving (`time-off-impact.tsx`) and the ones marked. It
    opens on the next workday without an entry (`getNextFreeWorkDay`; owner's request, 2026-12-31).
  - A past month with no entries has no known salary (`CycleEarnings.isUnknown`): `getBalance` returns `null`, the
    arrival card says so instead of the big number. Days can still be logged.
  - Once a cycle has closed, unlogged workdays still count as expected; the arrival card says how many and how much they
    add, and links to the first one.
  - `CycleEarnings.openDays` (every unlogged workday of the cycle) is the count shown as "sem lançamento";
    `pendingDays` is the part already past. Don't present `pendingDays` as all that counts in the forecast.
  - **There is no "Dia normal" button** (the one-tap normal day was removed at the owner's request, 2026-12-23: don't
    bring it back). The day is logged with Manhã / Tarde and "Salvar", or "Não trabalhei"; "Apagar" removes it.
  - **Work timer** (owner's request, 2026-12-15; `work-timer.tsx`, `use-work-timer.ts`, `services/work-timer.service.ts`,
    `lib/work-timer-storage.ts`): in "Lançar hoje", **on today only**, **always shown** (owner's request, 2026-12-23: it is not folded behind a button):
    clock, bar toward the period's goal (half of `hoursPerDay`: 4h by default; the bar stops at full but **the clock keeps counting** past it, owner's request 2026-12-15, and the text adds the extra time) and two fields,
    **no start button** (owner's request, 2026-12-15): "Comecei às" (the time the person began; the clock counts from it
    to the wall clock) and "Parei às". Confirming the stop time (blur or Enter, which doesn't submit the day) moves
    stop − start to Manhã, clears the start and zeroes the clock; the next round goes to Tarde. Under the clock a **money counter** (owner's
    request, 2026-12-15; `getElapsedValue`: elapsed time × today's hourly rate, in ink) shows what the counted time has
    earned so far; it keeps going past the goal like the clock. While it counts, a line under the bar says **what time the
    goal is reached** (owner's request, 2026-12-29; `getGoalMinuteOfDay`, tested): "Completa 4h às 12h15" in the morning
    and, in the afternoon, the whole day ("Completa 8h às 17h30", discounting the morning's hours); "Completou" once
    reached. With both filled it
    would replace the afternoon, so it asks first. A stop not after the start is refused. **The afternoon continues from the morning** (owner's
    request, 2026-12-17; `getDayElapsedMs`): in the afternoon round the clock, the money counter and the tab title start
    at the morning's hours and the bar's goal is the whole day; a complete day with the clock stopped shows zero; what goes
    to Tarde is still only that round. It **never saves the day by
    itself**: the form's "Salvar" does. Time comes from the clock (`now − start`), not from ticks; no overnight
    shifts. The state is the **one exception to "localStorage only keeps the theme"**: `rumo:work-timer` (just the
    start time, zod-checked, other days' values are ignored, not in the backup), so reloading mid-shift doesn't lose it.
    The map's numbers show only what is saved: they don't follow the clock or hours not yet saved (owner's request, 2026-12-16).
    While it counts, the clock is also the **tab's title** ("02:15:07 · Manhã", `useTimerTabTitle`); stopping or leaving
    the page puts the previous title back (only if nobody changed it meanwhile). A hidden tab may update it less often
    (browsers throttle timers there), but the value is always taken from the clock.
- `rumo:investments` — `{ cdiRate, cdiPercent, items }` (defaults 13.65% a year and 115%). One rate for all items.
  - An item is `{ id, name, balances }`; `balances[month]` = what there was at the start of that month, effective until
    the next informed value. Editing the value in a month writes that key only if it differs from the estimate, so
    earlier months don't change. Deleting removes the item from every month (with undo).
  - Everything else is **estimated, never stored** (`services/investment.service.ts`): 252 business days a year, 21 a
    month; the percentage applies to the daily rate. The CDI comes from the Banco Central (see "Banco Central"
    below) or is typed by hand, and a new rate recalculates every month.
  - Net values use the regressive income tax table, counted from the item's first month; IOF is ignored. They are not
    part of income, balances or what "Próximos meses" says can be saved.
  - **The savings are the "Reserva" island of the net worth map** (`wealth-map.tsx`) and a slice of the
    donut beside it (`mix-card.tsx`), which also says what it yields in the **calendar month**. A tap on the slice's row opens `reserve-sheet.tsx` (the edit form, or the list when there is more than one item). A new value is added from "Novo ativo", category **Reserva** (`asset-form.tsx` swaps
    its fields for `investment-form.tsx`, starting in the calendar month). It is still `rumo:investments`, not a row in
    `assets`: no ticker, no operations, no quote. The "Reserva em 12 meses" card was **removed** (owner's request,
    2026-12-09): don't bring it back. The CDI rate is edited in Configurações.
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
    Quantities keep **8 decimals** (a Bitcoin's smallest fraction). In the field (`parseQuantity`, `lib/decimal.ts`, tested) a dot
    before three digits is a thousands separator, except after a leading zero: "0.350" is a fraction, not 350.
    Splits aren't modelled.
  - Price: automatic quote → `manualPrice` → average price ("sem preço atual", no gain shown). Stocks, FIIs and ETFs are
    quoted by brapi; Tesouro and crypto by open sources (owner's request, 2026-12-28; see "Tesouro, crypto and B3" below);
    only `international` is never quoted (`isManualClass`: the price is typed). `Quote.source` says where it came from.
    The panel shows the manual price field only when there is no quote.
  - Dividends (`hasFetchedDividends`: stock, FII, ETF) come from B3 and are computed, not part of the user's data or the
    backup: rate × quantity held on the record date (data-com), gross; amortisation and capital refunds are left out.
    `manualDividends[month]` is the asset's typed total, and replaces B3's for that asset and month only.
  - The net worth map (`wealth-map.tsx`, assets + savings of the **calendar** month), the donut and "Ativos" show
    **today**, whatever month is selected (no price history is fetched from brapi). The dividends of "Seu dinheiro trabalhando"
    follow the selected month.
  - The footnote of "Seu dinheiro trabalhando" says how much of the selected month's **fixed** expenses the dividends
    cover (`getPassiveCoverage` in `overview.service.ts`, computed, never stored): the average received per month
    (gross, only what was already paid) from the first month with a dividend within the 12 before, not a fixed ÷12, so a
    recent start isn't diluted. It needs dividends: B3's (since 2026-12-28) or typed by hand.
- `workout` — `{ logs, measures, plan }` (`types/workout.ts`; tables `workout_logs` and `body_measures`, the plan in
  `user_settings.workout_plan`).
  - `logs[exerciseId][date] = { sets: [{ kg, reps }], note }` (`sets` up to 20; a day may have only a note, which is not
    training). Records from before the sets (`{ kg, reps }`) are read as one set, in the database and in old backups;
    the old `kg`/`reps` columns are still written with the heaviest set. The exercise id is `<session>-<key>`
    (`pe-extensora`), the same as the old app, so its history lands in the right place; renaming a key in
    `lib/workout/plan.ts` detaches that exercise's history (to move an exercise between sessions or share one between
    two, add it to `LOG_ID_OVERRIDES` there: the supino máquina sits on the Extra sheet but keeps `pu-supinomaq`, and both
    elevação lateral are `pu-elevlat`; `supabase/merge-elevlat-history.sql` folds the old `cp-elevlat` rows into it,
    run once). **The day logged** (owner's request, 2026-12-09) is today, or a past day of the current week tapped in the
    week card (`pickedDate` in `workout-view.tsx`; a day that hasn't come yet still logs into today).
  - `measures[date] = { weight, waist, hips, chest, shoulders, arm, thigh, calf }` (partial; centimetres, weight in kg).
    All eight are in the table again, hips included (the December 2026 "Treino" design brought it back; it had been
    hidden on 2026-12-09).
  - `plan` (`null` = the app's default) is `{ week, sheets, custom }`: the sheet of each weekday (Monday first; `null` =
    rest; default `DEFAULT_WEEK`: Extra, Perna, Empurrar, Puxar, Perna), each sheet's exercises and number of sets, and
    the names of the exercises the owner created. The **four sheets and the content of each app exercise** (reps, RIR,
    rest, muscles, warm-up, load step, notes) are fixed in `lib/workout/plan.ts`; a created exercise is 3 × 8–12 with a
    2,5 kg step and no muscles (`services/workout-plan.service.ts`, tested). Removing and adding back an app exercise by
    name reuses its id, so the history returns.
  - Everything else is computed, never stored:
    - **Load** (`workout-strength.service.ts`): `getProgressAdvice`, from the sessions **before** the day: every set of the
      sheet at the top of the range with the last load → raise by the exercise's `step`; `STALL_SESSIONS` (3) sessions
      without passing the best estimated 1RM → stalled (check sleep, food and adherence first); otherwise hold and chase
      one more rep. A record from before the sets counts as the working set. `describeWarmup` rounds to the step.
    - **Volume** (`workout-volume.service.ts`): sets per muscle per week from the sheets on the week's days (1 = direct,
      0.5 = indirect; `SETS_RANGE` 10–20, a reference from hypertrophy reviews, not a stored goal). Custom exercises
      don't count.
    - **Body** (`workout-body.service.ts`): the weight as a 7-day average and its pace in kg/week (least squares over the
      last 28 days, needs 3 readings spread over 10+ days) against 0.25–0.5% of body weight a week (`WEEKLY_GAIN`); the
      table's two past columns are the last two days **with a tape measure** before today (a lone weighing doesn't push
      them out).
  - Writes: each set, note and plan change saves at once (the screen is optimistic); measures save with their button.
    `importLegacyBackup` merges the old app's `treino-backup-*.json` (`{ app: "treino", loads, measures }`) into the
    account instead of replacing it.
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
- `priceHistory` — `Record<date, Record<ticker, price>>` (`types/price-history.ts`, table `price_history`, one row per day;
  owner's request, 2026-12-28; `services/price-history.service.ts`, tested). `use-price-history.ts` saves today's prices
  when `/investments` opens and the quotes arrive (brapi's or the typed one, never the average price), so a day without a
  visit has no row; a later visit on the same day updates it. **Prices are stored, never the total**: correcting or adding
  an old operation also corrects the past days. A failed save is silent (nobody asked for it). `null` in `AppData` means
  the table doesn't exist yet (different from empty): nothing is saved then. Optional in the backup, like `workout`.
  **No screen reads it** since the chart against the CDI was removed (2026-12-29); it is still saved because a past day's
  price can't be fetched later (`getGainHistory` turns it into the result of each day).
- `house` — `House` (`types/house.ts`, tables `house_settings`, `house_bills`, `house_purchases`, `house_boxes`; writes
  in `house.service.ts`, every number computed in `house-summary.service.ts`, tested).
  - **Card invoice closes on the last day of the month** (owner's request, 2026-12-19; `getClosingDate` in `house-summary.service.ts`, tested): from January 2027 month M is the calendar month (1 to the last day). Up to November 2026 it closed on the 26th (M covered 27 of M−1 to 26 of M), and those invoices stay as they were; **December 2026 is the transition, 27/11 to 31/12**, so purchases of 27–30/11 already in December stay there (owner's request). Variable-length cycles are fine everywhere (weeks, pace, weekly limit) because they all read `getInvoiceCycle`. A purchase is `{ date,
    category: market | meat | fuel | installment | other ("Outros": no goal, not in the weekly food; a database from before it needs `supabase/add-house-other.sql`), amount, note, installments, checkedMonths }`. **Whose card** (two cards, one per person): a tap on the check cycles empty → blue (`--partner-second`, second person) → pink
    (`--partner`, first person) → empty. **Standard across the house page** (owner's request): the first person (Thais) is
    pink and the second (Julio) blue (it was green until 2027-01-01: too close to the app's own greens), everywhere a person has a colour (`PERSON_COLORS`). No column and no other control (owner's request: only the check's colour, no new
    SQL): pink is a `[0]` prefix in `note`, read and written only through `lib/house-card.ts`; an installment one
    repeats on the next invoices with `amount` each.
  - Bills have `flow: expense | income` (incomes are deducted before the split: the father's INSS, an extra). Fixed ones
    carry forward like fixed expenses (`amounts`/`overrides`); **variable** ones count only the month typed ("conta não
    chegou"). A bill with items (`parentId`) is worth their sum. "Cartão da casa" (the invoice) and "Caixinhas" (deposits
    of the month) are automatic lines. **Each person pays half** of `total − incomes`; `settings.paid[month]` marks it.
  - **Two phones at once** (owner's request, 2027-01-01): "Já pagou" and a box's deposit save **only what changed**, through
    the SQL functions `set_house_paid` (the final state, never "toggle") and `add_house_box_entry`, because resending the
    whole `paid` or `entries` from an old copy erased what the other phone had just saved. For the same reason saving the
    settings doesn't send `paid`, and editing a box doesn't send `entries`. Don't go back to saving the whole row there.
    Purchases and bills still save the whole row.
  - **Daily offers of Sombrio, SC** (owner's request, 2027-01-02; `offers-card.tsx` at the top of "Notas fiscais", even with no
    note; `services/offers.service.ts`, tested): the markets' flyer prices in **`lib/offers/sombrio-offers.json`**, a file in
    the project, **not the database and not in the backup**. **Who updates it:** the owner, on a day they go to the market,
    asks Claude to check; Claude reads the flyers (`comboatacadista.com.br/ofertascombo` and
    `institucional.giassi.com.br/ofertasgiassi`; the prices are inside images, read them at full size) and rewrites the
    file with `researchedAt`. Only food; no guessed price. It shows on the deployed app only after a commit and push.
    Each offer has `size` + `unit` (the package in kg, l or un), `price`, `clubPrice?`, `group`, `until` (hidden after that
    day) and `match?`: **the same `match` in two stores is what compares them**, by unit price; set it only for the same
    kind of product. Views: "Comparar" and one per store, with a search.
  - **"Suas compras, nota a nota"** (`bought-card.tsx`, 2027-01-02): each note of the period, opening its items, and a
    search over what was bought ("Quanto paguei em...?"). "Preços que mudaram" and "Mercado a mercado" are only drawn when
    they have something to compare.
  - Boxes: `openingBalance` never counts as a month's bill, deposits do, withdrawals don't. A box may cover a bill, worth the sum of its
    items when it has them ("12 meses de Unimed") or have a target.
  - **Card goals** (Configurações → Casa; `getCategoryGoal`): market, meat and fuel in `settings.goals`, and **installments**
    (owner's request, 2027-01-01) in `settings.weeklyLimit` / `weekly_limit`, the unused column of the old weekly food limit,
    reused so no new SQL was needed: despite the name it is the month's installment goal. "Outros" has none. The card
    total (`getPace`, "cabem no cartão") still counts only market, meat and fuel, and the installment street has no
    "today" mark, because installments all enter on day one.
  - "Comida da semana": market + meat by purchase date, Sunday–Saturday weeks inside the invoice cycle (a piece under 4
    days joins its neighbour), against **the month's market + meat goals** (`getMonthlyFoodBudget`). **Each week gets its share of what is left of the goal** (left ÷ weeks still to come; R$ 1.300 over 5 weeks starts at R$ 260 each), **and a week that spends more than its share has its limit raised to what it spent, the rest of the goal being split again among the following weeks** (owner's request, 2026-12-20; `getWeekLimits`, tested, computed, never stored: R$ 621 in week 1 leaves R$ 679, so R$ 169,75 for each of the 4 others). Spending less than the share gives nothing back to the next weeks; the cents of the division stay in the last week; when the goal runs out the weeks still to come have limit 0. Since the limit rises to the spend, **a week only counts as over when the month's whole goal is passed** (owner's correction, 2026-12-20; `WeekLimit.over`, the part of that week's spending beyond the cumulative goal: only that is amber; otherwise no red). **The card was redone to be easier to read** (owner's request, 2026-12-20; `food-week-card.tsx` + `food-week-row.tsx`, numbers from `getFoodMonthStatus`, tested: per week `left`, `passed` = `borrowed` (came from the next weeks, not an overrun) + `over` (beyond the month's goal)): no header pill; a sunken box on top answers **how much still fits this week** (big number; amber "+R$" only when the month's goal was passed; "Por semana" before the invoice starts, nothing when it has closed) and "No mês R$ X de R$ Y · restam / sobrou / passou" with a thin bar. Each week says "R$ gasto de R$ parte" and then "cabem mais" (current), "sobrou" (past), "+R$ das próximas" (muted, with a line saying it came from the following weeks, which got smaller) or "▲ estourou" (amber); a week still to come says "pode gastar R$ X", with a line when its share is smaller than the equal one, or "a meta do mês acabou". Bar: the share's room in a faint green up to the tick, the spend in `parcel`, what came from the next weeks in a paler green, and only the overrun hatched amber.
  - **The house share is a line in the personal expenses** (owner's request, 2026-12-27; it replaces the earlier answer that
    the two were independent; `services/house-share.service.ts`, tested). `house_links` ties a personal account to a house
    account (`person` = position in `people`, `start_month` = first month it counts); the table has RLS with **no policy
    and no grant**, so links are made only in the SQL Editor. `get_linked_house` (`security definer`) returns the
    linked house (with its id and receipts), loaded as `AppData.linkedHouse` (`null` without a link). `withHouseShare` adds a
    computed fixed expense, "Contas de casa", with the same `share` as "Cada um paga": the real value on closed
    invoices and, from the open one on, the larger of the last closed month's and the open invoice's (owner's request,
    2026-12-30, and for the open invoice too, 2027-01-01; the card purchases still to come don't exist yet). It is **never
    stored** and not in the backup. Every screen that sums expenses must read them through `useStoredData` or
    `withHouseShare`; the repository's list doesn't have it. On the dashboard it is `house-share-row.tsx`: the value can't be edited there, the
    note says closed, "até agora" or estimate (the open invoice says when it closes), and its check **is** the person's "Já pagou" (`settings.paid`): marking it there or on `/house` is the same (owner's request, 2027-01-01; only when the link can write, `canOpenHouse`).
  - **Receipts (notas fiscais)** (owner's request, 2026-12-19; table `house_receipts`, `HouseReceipt` in `types/house.ts`, one row per note, **items in a `jsonb`** array): **the owner photographs the receipt and an AI reads it** (owner's request, 2026-12-19, replacing the NFC-e QR reader of the same day, which was **removed**: Santa Catarina's site ends the QR path in a captcha; don't bring back `qr-reader.tsx`, jsQR, `receipt-parser.service.ts` or the Fazenda fetch). "Escanear nota" (button in "Lançar compra", `receipt-sheet.tsx`) has "Tirar foto" (a hidden `<input type="file" capture="environment">`, which opens the phone's camera) and "Escolher da galeria" (the same input without `capture`). The browser shrinks the photo to JPEG, longest side 2400 px, under 3.5 MB (`shrink-photo.ts`), and POSTs it as `multipart/form-data` (`photo`) to `app/api/receipts/route.ts`, which **goes the same way as "Análise com IA"**: checks the session, needs `OPENAI_API_KEY` (503), accepts only JPEG/PNG/WebP up to 4 MB, counts the request in the **same daily limit** (`consume_ai_request`, per account, so the house account has its own; nothing goes out if it can't be counted; 429 when it's over) and calls `lib/openai/receipt.ts` (`server-only`, Responses API with the image as a data URL, `detail: "high"`, structured output from `receiptReadingSchema` in `schemas/receipt-photo.schema.ts` via `zodTextFormat`, model `gpt-6.1-terra` by default (`OPENAI_RECEIPT_MODEL` changes it; owner asked for a cheaper model that still reads well, 2026-12-19: half the price of the analysis model, US$ 1 / 5 per million tokens, and better at images than the cheapest, `gpt-6-luna`), reasoning effort `low`, `store: false`; the photo is not kept anywhere). The AI returns store, CNPJ, access key, date, total ("Valor a pagar") and each item (code, name, quantity, unit, unit price, line total, plus `unsure` when the line is crumpled or faded); `isReceipt: false` or no items answer 422. `services/receipt-photo.service.ts` (pure, tested) turns that into a **draft**: texts trimmed to the stored limits, discounts (negative lines) and nameless lines dropped, a missing total becomes the items' sum, a missing or future date becomes today and is flagged, the **access key is checked by its mod-11 check digit** (`isValidAccessKey`) and the **CNPJ is taken from inside the key** (digits 7–20, `cnpjFromAccessKey`) when it is valid, else the CNPJ the AI read. **Before saving, a review screen** (`receipt-review.tsx` + `receipt-fields.tsx` + `receipt-item-editor.tsx`) lets the person fix everything: store, date, total, the key (optional, grouped in fours, says whether it checks out), and each item (a tap opens name, quantity and line total; the unit price is recomputed by `resolveUnitPrice` when the numbers stop matching; "Pronto" clears the amber "Confira esta linha"; add and remove lines); it says how much the items add up to against the total. `finishReceipt` builds the stored note and refuses, in words, a key that doesn't check out, a future date, a zero total or an empty list. **The access key is optional** (owner's answer, 2026-12-19; `supabase/add-receipt-photos.sql`): without it the note is saved the same way, only without the guard against the same note twice. Saving a note **creates a `market` (or `meat`) purchase** with the note's date and total (`note` = store name, one invoice, no installments) and ties the note to it (`purchaseId`); **before that it offers the similar purchases already typed by hand** (`findLinkCandidates`, tested: market or meat, one invoice, no note yet, up to 2 days apart, amount within the larger of R$ 5 and 5%, never more than 20% of the note (a R$ 3,99 purchase was offered for an R$ 8,76 note); at most 3, closest first) in "Essa compra já está na fatura?" (`receipt-link-choice.tsx`) with "Não, é outra compra": an identical one (same day and amount) comes chosen, with none the note is a new purchase, otherwise **the person has to choose** before "Lançar nota" (a double purchase makes each person pay more). Linking sets the purchase's amount and date to the note's (what the card charged); the service only accepts a purchase that is one of the candidates. The photo part is `receipt-sheet.tsx`, the review part `receipt-review.tsx`. **In the purchase's edit window** (`purchase-receipt.tsx`, under the form) the linked note shows its items and "Desligar nota" (asks first): only the note is deleted (`deleteReceipt`), the purchase stays as it is; to get the items back, scan the note again. A wrong category is fixed by editing the purchase. For a new purchase the sheet also asks **"De quem é o cartão?"** (the two people with their colours; optional, a second tap undoes): choosing writes the same state a tap on the check would (`checkedMonths` with the note's invoice month, plus the `[0]` prefix for the first person), so the purchase enters already checked in that card's colour; without a choice the check stays empty. **The manual purchase forms ask the same** (owner's request, 2026-12-19): the quick card and the "Nova compra" window show `card-choice.tsx` (shared with the receipt sheet) for a new purchase only; `addPurchase` writes it the same way (`card` in `addPurchaseSchema`, not stored apart); editing a purchase doesn't show it (the check in the list does that). The 44-digit access key, when there is one, is unique, so the same note can't be saved twice; when the other phone saved it first, the database's unique error (`isUniqueViolation`, `lib/data/errors.ts`) becomes `ReceiptRuleError` and the sheet says the note was already saved instead of the generic "Confira a internet". Deleting the purchase deletes its notes (database cascade and in memory). The two writes go through one queued `persist` (`saveReceipt`); if the note fails, the purchase goes back to what it was (a new one is deleted, an adjusted one restored). A store is the **CNPJ root** (first 8 digits) **plus the first own word of its name** (`storeKey`; Giassi and Combo share the root and have different prices, fixed 2027-01-02): branches of a chain count as one store (their codes are usually shared), and "Onde comprou" says how many branches appeared. A product is **store key + the store's own code** (codes mean nothing across chains), so prices are only compared within a chain, and only in the same unit (by the kilo and by the piece are two products). **Metrics** (`receipt-metrics.service.ts`, tested, computed, never stored; follow the "Mês a mês" 3/6/12 control, by invoice month): `receipts-card.tsx` ("Notas do mercado": total, per visit, items read, what weighs most (with the store's name when the same product appears twice), where the owner bought) and `prices-card.tsx` ("Preços que mudaram": unit price of the first vs the last note of the period). **Each product, store and product type says which months its notes are from** (owner's request, 2027-01-01; `receipt-months.service.ts`, tested: invoice months, "3 vezes, em nov a jan"); the price cards already show each note's date. Both are **rendered only with at least one note** (`notes`, `prices` areas at the end of the board): a card whose `grid-area` is not in the `present` set makes the grid add implicit columns and squeezes the whole board to half the width, so never render a card without adding its name to `present`. It is part of the backup (`house.receipts`, defaults to `[]` in older files).
  **Product metrics** (owner's request, 2026-12-19; `product-group.service.ts` and `receipt-products.service.ts`, tested, computed, never stored, no new SQL; they follow the same 3/6/12 control and are rendered only with at least one note, areas `types` and `compare`): (1) `product-types-card.tsx` ("Por tipo de produto"): the notes' spending by type (Carnes e ovos, Laticínios, Hortifrúti, Mercearia e padaria, Bebidas, Limpeza e higiene, Outros) and the item count of each (the heaviest product per type was dropped on 2026-12-20, owner's request: "O que mais pesa" in "Notas do mercado" already lists it; `GroupStat.top` stays in the service). **The type is deduced from the printed name** (`classifyProduct`: accent-free word prefixes, first matching rule wins, cleaning before dairy so "creme dental" isn't a dairy), because the note carries no category; it is an estimate and the card says so; a wrong or missing type is fixed by adding a term to `RULES`, not by storing anything. (2) "Preços que mudaram" (`prices-card.tsx`) got a top box, **"Subiu desde a última compra"** (`getPriceAlerts`: last note against the one before it, same store, same unit, at least `PRICE_ALERT_THRESHOLD` = 5%, up to 5), beside the first-to-last list. (3) `store-compare-card.tsx` ("Mercado a mercado", `getStoreComparison`): the same product in 2+ stores, **united by the printed name** (accent and case ignored) and unit, since codes only mean something inside a chain; so it is conservative (the same item named differently isn't compared); the price is each store's last note; it says who was cheapest in how many products and the biggest differences. (4) "Comida da semana" (`food-week-card.tsx`): under each week's bar, a thin bar split by product type from that week's notes (`getWeekMixes`, `group-bar.tsx`) plus a "Sem nota" slice for what the week spent without a note; weeks with no note show none. The type colours are `--slice-*` (`product-group-meta.ts`), always beside the name and the value. "O que mais pesa" was already in "Notas do mercado".
- **Backup** (`schemas/backup.schema.ts`): `{ app: "rumo", version: 3, expenses, income, investments, assets, workout, suggestions, priceHistory, house }`; import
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
  2026-12-23): don't bring it back. `getMonthClose` stays, only to feed the surplus split in a closed cycle (what was
  logged minus the month's expenses; unlogged workdays count as zero).
- **Repeated numbers** (owner's request, 2026-12-20): don't add a second place that says the same number unless the
  owner's design asks for it.
- `reserve-card.tsx` (title "A reserva segura N meses"): months of **fixed expenses plus the month's installments** the
  savings (`rumo:investments`, estimated for the selected month) cover, the same base as the reserve floor of the portfolio limits
  (`commitmentMonths`, owner's request, 2026-12-20: the card and the analysis prompt show the same number). Twelve blocks, one per month of
  spending, with the current goal outlined (3, then 6, then 12: a reference, not a stored goal); the amount each mark
  needs (owner's request, 2026-12-21); and a box with the next goal, its bar and, with the fixed "Reserva" expense
  (below), the months left at that amount a month (`getMonthsToSave`, without the yield). The subtitle says how long the reserve lasts once the installments end and, with the assets at
  cost, how many months (`commitmentWithAssetsMonths`; at cost, so the dashboard never calls brapi).
  **To be the same number as the limits after the cycle closes too** (2026-12-30; `getSavingsMonth`, tested): in the pay cycle's
  month, the card and the analysis prompt divide **today's savings (calendar month)** by the expenses of the **pay cycle's month**. Another month
  picked on the dashboard keeps its own estimate.
  **The monthly cost of the reserve is always rounded up to the next hundred** (owner's request, 2026-12-21:
  `ceilToHundred` in `lib/utils.ts`, applied in `getReserve`'s `commitmentMonthly`). The surplus stages use this same
  base (owner's request, 2026-12-23); only the coverage line of the analysis prompt still says months of fixed expenses
  (`savedMonths`).
- "Treino e trabalho" (**the chart moved from the dashboard to `/workout`**, owner's request, 2026-12-20; it is now the
  foot of the week card): the last 3 weeks, hours worked and days trained side by side (`getRecentTrainingWeeks`), and
  one sentence from `getTrainingLink` when there is enough history: last 12 **complete weeks** (Mon–Sun) with ≥3 logged
  work days and from the first workout log on, needs 6 of them, splits at the median (raised until each side has ≥2
  weeks) and compares the average hours. The sentence says it is an observation, not a cause. The dashboard has only a
  one-sentence shortcut to it (`training-link-card.tsx`, December 2026 design).
- **The surplus split** (`surplus-column.tsx`, the last column of "Para onde vai o salário"; it was its own card, "O que
  fazer com a sobra", until the December 2026 design; `services/surplus.service.ts`, only with expenses and a known
  salary): a suggested split of the surplus **the person already has** (owner's request, 2026-12-21: what was logged minus
  the month's fixed expenses and installments, **not** the forecast; with nothing logged yet it is those as a shortfall, "Falta até
  agora"); in a closed cycle, what was actually left, under "Sobrou" / "Faltou". The percentages are **rules of thumb,
  not research findings** (the card says it's not advice), fixed in `SPLITS`, by reserve stage (savings ÷ fixed expenses
  plus the month's installments, `commitmentMonths`): under 6 months **30 invest / 70 free** (owner's request, 2027-01-01: part of it, without committing the whole surplus; it replaced "nothing to invest");
  6 or more 50 invest / 30 time off and year's costs / 20 free. Without fixed expenses or
  installments the first one is used. **Under the split, "Onde investir em <mês>"** (owner's request, 2027-01-01; `monthly-investment.tsx`,
  `services/monthly-investment.service.ts`, tested, computed, never stored): the month's invest slice
  (`SurplusPlan.investPlanned`: the forecast's while the cycle is open, so the list doesn't change every day) divided among
  a few papers. Classes by `ALLOCATION_LIMITS`, at cost: the international floor first (only `FOREIGN_ETFS`), then a stock, a FII
  and Bitcoin, each up to its caps and 40% of the amount, and the Treasury with the rest. The paper is the first of the
  imported research (`rankSuggestions`) that isn't above its price ceiling and fits at least one unit; a month without its own research
  uses the last one and says so. Purchases after the cycle closes don't change that month's list. Each row opens the
  reason and the risk. Without any research it isn't shown.
  **There is no reserve slice** (owner's request, 2027-01-01: they save a fixed
  amount a month, entered as a fixed expense, so it leaves before the surplus): don't bring it back.
  **That expense is recognised by its name** (same day; `services/reserve-expense.service.ts`, tested, no new SQL): a
  fixed expense called "Reserva" or "Reserva de emergência". It leaves the salary like any bill (totals, map, forecast,
  surplus), but it isn't a **cost**: `getFixedCosts` / `getFixedCostTotal` leave it out of `getReserve` (card, limits,
  surplus stage), of "Viver de renda" and of the dividends' coverage, and the analysis prompt says it apart
  (`Reserve.monthlyDeposit`). It is **new money**, though: it sets the months left to the reserve goal, adds to today's
  pace in "Viver de renda", and the forecast's subtitle says how much goes to the reserve besides the surplus. In "Fixos" its row has a note
  under the name and an icon in the place of the checkbox, like "Contas de casa" (owner's request: keep the icons); a tap
  on the icon marks it and turns it into a check (`icon-check.tsx`).
  **Marking it as paid puts the money in the savings** (owner's request, 2027-01-01; `services/bill-payment.service.ts`,
  `getDepositChange` in `investment.service.ts`, tested, no new SQL): its value is added to the
  balance **of the bill's month**, the one the "Reserva" card shows with that month picked (`getSavingsMonth`; a bill of a
  month to come goes into today's calendar month), and to any balance already informed for later
  months, in the item called "Reserva" or, without one, the first (with none, it creates one). Unmarking takes it out. A
  toast says so. The two writes go in one queued `persist`; if the savings fail, the mark is undone. The app doesn't know
  about a deposit already typed by hand in the balance: marking after that counts it twice.
  `deductSingles`, tested): the column's surplus is what was logged minus fixed and installments, and the one-offs are taken from "Livre" and, only when it runs out, from
  "Folgas" and "Investir", in that order, so the slices add up to the money that is really
  left (`SurplusShare.usedBySingles`). When they pass the surplus there is no split and the column says how much is missing
  (`SurplusPlan.missing`). The map's arrival, the salary bar and the forecast still subtract them: they show cash, not the split. **Before the split**, it
  holds back what the next 6 months can't pay by themselves (the lowest point of their running balance). With a shortfall
  there is no split: extra hours that cover it, and using the savings before the card's revolving credit. Not stored and
  not a goal: the app doesn't track whether it was followed.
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
- **brapi's dividends are only the fallback** (2026-12-28): B3 answers first (below), and brapi is asked only for a ticker
  that B3 didn't answer and that has nothing stored. The rule below still protects the trial in that case.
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

## Tesouro, crypto and B3

Open sources without a key (owner's request, 2026-12-28), server only, each route checking the session. Requests say
`investment-tracker/1.0` as the client; don't disguise them as a browser. Public sites sometimes leave a connection
hanging and answer the next one, so use short timeouts with `withRetry` (`lib/retry.ts`), not long waits.

- **Prices**: `app/api/prices?treasury=<name>&treasury=…&crypto=BTC,ETH` (`pricesUrl`), read together with the brapi quotes
  by `app/investments/use-quotes.ts`. `missing` (not found) and `failed` (no answer) are told apart on the screen.
  - **Tesouro** (`lib/treasury/bonds.ts`): the redemption price (what the position is worth), from the Tesouro Direto site's
    list (`/o/rentabilidade/resgatar`, the day's price, undocumented), and, **for a bond the list doesn't have** (on a
    holiday it may bring only Tesouro Reserva; 2026-12-31) or when it fails, the open data file of Tesouro
    Transparente (15 MB, newest day first: only the first 32 KB are read; one or two business days late; unstable). Cached
    1 h with `unstable_cache`, because `fetch`'s cache would store the whole file; anything older than 15 days is refused.
    The bond's name is free text, so `findBond` (`services/treasury.service.ts`, tested) looks for type + year, and "com juros
    semestrais" apart; on Renda+ and Educa+ the year in the name is when the income starts, 19 and 4 years before maturity.
    In doubt it returns nothing: never guess a price.
  - **Crypto** (`lib/crypto/prices.ts`): Mercado Bitcoin and, for coins it doesn't trade or when it fails, CoinGecko (a
    shared limit per IP, without a key). Next's `fetch` cache, 10 min. Binance is left out: it blocks some cloud servers.
- **Dividends** (`lib/b3/dividends.ts`, `services/exchange-dividends.service.ts`, tested): the B3 site's own endpoints
  (undocumented; parameters as base64 JSON in the URL; the JSON may come inside a string). One answer has every paper of
  the company or fund, so the **ISIN** picks the ticker's (`ACNOR` = 3, `ACNPR` = 4…, `CDAM`/`UNT` = units, `CTF` = fund
  shares; subscription receipts pay another amount). Payment date 31/12/9999 means none yet.
  - **B3 seems to list only what is paid from January 1st of the current year on** (checked with CMIG4 and ABEV3), so each ticker's events are
    kept in `brapi_cache` under `b3:<ticker>` (no new SQL): 12 h cache, last answer when B3 fails, and the history of past
    years (`mergeDividends`: the current year is always what B3 says now, earlier years are kept). **Don't clear those rows**: what
    B3 dropped can't be fetched again.
  - Tickers go **one at a time** (~0.1 s each; bursts seem to make the site hang), and after the first failure the others use what
    is stored until the next visit.

## Banco Central

- Public APIs, no key and no quota (owner's request, 2026-12-28), server only (`lib/bcb/`); each route checks the session.
  Every call goes through `fetchBcb` (Next's `fetch` cache, not `brapi_cache`), which **tries twice**: now and then the
  Banco Central answers 304 or an empty body to a good request.
- **CDI**: SGS series 12, the CDI of each business day (`app/api/cdi?from=<year>`, cached 6 h). A daily series takes **10 years at most per request**. The annual rate is
  computed from the daily one (`toAnnualRate`; equal to the official series 4389 on every day since 2017).
- **The saved rate updates by itself** (`app/investments/use-cdi.ts`, on `/investments` and in Configurações), with no
  extra column: a saved rate that the Banco Central published in the loaded history is just old and is replaced; one it
  never published was typed by the person and stays (`getRateUpdate`), with "Usar a do Banco Central" beside the field.
  Without an answer the saved rate is used and nothing is written.
- **The assets against the CDI** (`getPerformance`; the comparison is only in the analysis prompt, the net worth card uses its gain and return) uses each day's real rate from the date of each operation (`getCdiFactor` in `cdi.service.ts`,
  tested): the day of the purchase earns, today doesn't; business days not published yet repeat the last rate; days before
  the history, or everything when there is none, use the saved rate. The savings estimate still uses one rate for all months.
- **Inflation** (`app/api/inflation?from=<year>`): the median 12-month IPCA forecast of the Focus survey (Olinda API; the
  past 12 months, series 13522, if it fails) and the IPCA of each month (series 433, not shown anywhere since the chart was removed). The forecast is, as a reference, in "Ajustar" of
  "Viver de renda" (`getRealReturn`).
- **Dollar** (`app/api/dollar?date=`, series 1, PTAX sell; the last business day when there is none): `dollar-converter.tsx`,
  in the purchase, sale and typed price forms of international assets except BDRs (`isPricedInDollars`). It uses the rate
  **of the operation's date** and only fills the price field with a tap; what is stored is still in BRL.

## Charts

Hand-built with HTML/CSS/SVG (no chart library). Designed **for the phone first**:

- **Drag to read** (`use-scrub.ts`): no floating tooltips on touch (the net worth month by month has one **for the mouse
  only**, see `growth-tooltip.tsx`). A finger dragging over a time chart (or a mouse hovering)
  updates a fixed readout, so the finger never covers the numbers. The overlay needs `touch-pan-y` so the page still
  scrolls. The monthly charts are read-only: neither tap nor click changes the page's month. Never put horizontal scrolling on a chart: all columns fit.
**Dashboard** (redrawn on 2026-12-31 from the owner's second pair of designs "Painel · claro" and "Painel · escuro", only
above "Para onde vai o salário"; the cards from there down didn't change): the map section (`MonthPath`), then the board
`bills forecast reserve training`, no card for the calendar, "Onde pesa", installments or month-close. Card
titles are sentences that answer the card's question, with an icon beside them (`components/ui/card-title.tsx`).

- **The map** (`month-path.tsx`; owner's request): the month's salary as a **route on a map that is the page's background**,
  edge to edge and behind the header, fading out right above "Para onde vai o salário" (in the mockup it was a card).
  `services/salary-route.service.ts` (`getSalaryRoute`, tested, computed, never stored) gives the numbers: one stop per bill
  from the cheapest to the most expensive (owner's request), one light dot per workday, dark up to what was earned (the arrow), lime up to the forecast, the
  flag where it arrives. A tap on a stop shows its amount and how much is missing.
  - Drawing: `lib/salary-map/` (pure and always the same; **one landscape per month of the year**, following the Brazilian
    seasons (owner's request, 2027-01-01: beach and lake in summer, canals, harbor and fields in autumn, the June festival,
    snow and hills in winter, gardens, river and metropolis in spring, dunes in December; the order is `BUILDERS` in
    `index.ts`), the landing page reuses it), with its own `[light, dark]` colours through CSS `light-dark()`; the route uses the `--route-*` tokens. The map is
    only drawn in the browser, never in the first HTML. `map-stage.tsx` is the `-z-10` background (`map-terrain.tsx`) plus
    the layer that can be tapped (`map-pins.tsx`, names placed by `map-labels.ts`).
  - `use-map-camera.ts` places it: from 1280px the cards float over a frame as tall as the window, so the arrival shows without scrolling (owner's request, 2026-12-31; on a short window the map moves up); below that there is a free window
    (`MAP_VIEW_CLASS`) where the map follows the arrow and the cards come after it. A card floating on the map carries
    `MAP_CARD`, so no name is drawn under it.
  - Floating on it: `month-heading.tsx` (the month selector **straight on the map, without a
    card**, as on Investimentos and Treino; owner's request, 2026-12-31); `today-card.tsx` (lime, `.lime-scope`): the next
    bill the salary reaches, or "Contas pagas", then the day form (`earning-form.tsx`: Manhã / Tarde, "Salvar", the timer,
    "Não trabalhei" / "Apagar") for today or **another day of the cycle, picked on the date above the form** (`DatePicker`
    `variant="inline"`), and "Planejar folgas" at the foot; in a month to come, what awaits it;
    `cycle-note.tsx` at the top right ("Quinta, 31/12, dia útil 7 de 21. O ciclo vai de 23/12 a 22/01."; owner's request,
    2026-12-31, in the place of "E se eu trabalhar por dia", the pace simulator: don't bring that back);
    `arrival-bar.tsx`: the **forecast surplus** as the big number ("faltar" in amber). The date the bills are
    covered, the days to pay them, the bills and the salary were beside it and were removed (owner's request, 2026-12-31): don't
    bring them back. Beside it, in the same row from 1360px (owner's request, 2026-12-31; under it on narrower screens), the cycle so far (not in a month to come): "Já ganhou", "Média por
    dia", "Falta lançar" with the amber "N já passaram · lançar" link to the oldest unlogged day, and the distance from the plan
    in money and in **hours** (`CycleHours.difference`: logged hours against the plan, never the money divided by the rate; a
    day without an entry counts as planned). A past month with no entries (`isUnknown`) only says there is no salary.
  - **There is no day strip** (`day-strip.tsx`, one column per cycle day, with the recovered days in stripes; removed at the
    owner's request, 2026-12-31): don't bring it back. `getRecovery` and `getCatchUp` stay in `income.service.ts`, tested, unused.
  - **No strip of month maps** (the design's 12 thumbnails were built and removed at the owner's request, 2026-12-31): don't
    bring it back; the month changes only at the top. The salary battery (`salary-battery.tsx`), `salary-hero.tsx` and
    `coverage-block.tsx` were replaced by the map.
- `bills-card.tsx` (`bills`, "Para onde vai o salário"; redrawn 2026-12-24 at the owner's request): `salary-bar.tsx` with
  the whole month's salary (forecast), bills (fixed, installments) and, after a wider gap, the surplus (what remains,
  one-offs), then **three columns: Fixos, Parcelas with the one-offs under it, and Sobra** (owner's request; from a card width of `@4xl`; at half
  width the surplus goes below, across both; one column on phones). The bills are marked as paid there (`bill-group.tsx`,
  `bill-row.tsx`; an installment has one small block per installment). At the foot of Parcelas, **everything still owed
  in installments** (owner's request, 2026-12-28; `getOpenInstallmentsTotal`, from the selected month to the last
  installment, without the ones marked paid; earlier months aren't counted). The surplus column (`surplus-column.tsx`) has the
  surplus so far, the sum that gives it, "Sobrou líquido" (after the one-offs; only when there are any), "Como dividir"
  (one bar per slice, lime for what remains and `single` for what the one-offs used; advice instead when money is
  missing). The one-offs list says who pays for them in its title (`getSinglesTitle`). Keep it compact: the owner asked for a
  shorter card. "N de M contas pagas · faltam R$ X até dd/mm" counts all of them. Beside it, "Marcar tudo como pago"
  (owner's request, 2026-12-30; `mark-all-paid.tsx`, `setAllPaid`) marks every bill still open in the month in one
  request, with undo (only the ones it marked); it is hidden when none is left. It includes "Contas de casa" (2027-01-01).
  Lists are biggest first: **no sort button, no
  paid/pending filter** (don't bring either back).
- `forecast-card.tsx` (`forecast`, `forecast-columns.ts`, `forecast-bars.tsx`): 6 or 12 months from the selected one, the
  title saying how much can be saved. Read-only, no drag or hover: each column has the surplus above the month's name and
  installments and one-offs below, with a flag where a purchase ends or the person is free of installments; a narrow card
  draws one month per row. No y-axis and no list view. A radar was **rejected by the user**.
- `reserve-card.tsx` and `training-link-card.tsx`: see "Cross-area readings".
- `year-section.tsx` (the foot of the forecast card since 2026-12-29, owner's request: it was its own card;
  `services/year.service.ts`, tested, computed, never stored): the calendar year of the selected month, by pay cycle: the
  total earned as its heading, a sentence with what was left (no hours: owner's request) and one read-only bar per month
  (rows on a narrow card), apart from the forecast's bars because earned and surplus are different measures. It doesn't
  follow the forecast's 6 / 12 months (tried and undone at the owner's request, 2026-12-29). Months
  without entries are left out, with their bills. Earned includes the open cycle; **what was left counts only closed
  cycles from December 2026 on** (`LEFT_START`, owner's request: the earlier months' pay came from invoices and their
  bills aren't in the app). Hidden when the year has no entries; without expenses the card shows only this part.

`/house` (owner's request, 2026-12-16; redrawn in December 2026 from the owner's designs "Casa · claro" and "Casa ·
escuro"; `app/house/board-layout.ts`). **Two tabs**, "Este mês" and "Notas fiscais" (`HouseTab`, state in
`house-view.tsx`, **not stored**; the old "Mês a mês" tab is now one card of "Este mês"). Este mês: the map on top (`HouseMap`, below), then the board `cats week
buys bills boxes history` (owner's request, 2026-12-23: the two goal cards stacked beside the purchases, then "Contas da
casa" beside the saved money, right above "Mês a mês"); Notas fiscais: `notes types prices compare`, and with no note only
`receipts-empty-card.tsx`. The header (`house-header.tsx`) has the month selector, today's date with the day the invoice
closes, the tabs and, on receipts, the 3/6/12 period. The add button reads "Nova compra" ("Compra" below 400px,
`PageChrome.shortLabel`, so the header fits 360px). **The first person (Thais) is pink and the second (Julio) blue**,
also where the mockup used other colours (`PERSON_COLORS`).

- **The map** (owner's request, 2026-12-31, from the designs "Casa · claro" and "Casa · escuro"; `house-map.tsx`, only in "Este
  mês"): the **background of the whole top of the page**, edge to edge and behind the header, fading out right above the
  cards. It replaced `split-card.tsx` and `split-bars.tsx`; the cards under it didn't change. One street per card category
  leaves the house: its length is the goal (or what was spent, for Outros), it fills with the spending, what
  goes past the marker is over the goal (`--bad`, with "▲"), and the mark is where it should be today (`pace.elapsed`; not
  shown on the last day). A tap on a marker picks the category of the lime card, and the other way round.
  - Drawing: `lib/house-map/` (pure: `geometry`, `city`, `streets`, `labels`), values from `getCategoryStatuses`
    (`house-summary.service.ts`, tested), colours `--map-*` and the shadow `--elev-float` in the three blocks of
    `globals.css`. The city is always the same (seeded per block) and is only generated in the browser, never in the first HTML.
  - `use-map-view.ts` measures the space the floating cards leave free and fits the streets there; under 540px only the
    picked category shows its name. Positions are in `map-layout.ts`. The background (`map-background.tsx`) is `-z-10`, so
    what can be tapped is in `map-pins.tsx`, above it. Anything put straight on the map needs its own `bg-surface` pill
    (the logo, the month and the tabs have one).
  - Floating on it: the lime card, `paid-people.tsx` ("Já pagou" / "Falta pagar", a tap marks it) and `share-summary.tsx`
    ("Cada um paga", what the house costs, the incomes and what still fits on the card; the sentence on how to read the streets was removed at the
    owner's request, 2027-01-01: don't bring it back).
- `purchase-entry-card.tsx` (the lime card, `.lime-scope`): "Comprou algo para a casa?", "Escanear nota", the
  quick `purchase-form.tsx` (big amount, categories three per row, description only for Parcela and Outros, date beside
  "De quem é o cartão?") and `entry-pace.tsx`: the picked category against its goal and how much still
  fits on the card, **per week** (never per day).
- **There is no card-pace card** ("ritmo do cartão", `pace-card.tsx`, removed at the owner's request, 2026-12-23):
  don't bring it back. `getPace` stays for the foot of the entry card.
- `category-goals-card.tsx` (`cats`): one bar per category with a mark at its goal ("Outros" only with purchases).
- `food-week-card.tsx` + `food-week-row.tsx` (`week`): the weeks as table rows with the headline about the current one
  and the goals in the footer; the share / borrowed / over rule above is unchanged, and so are the receipt mixes.
- `boxes-card.tsx` (`boxes`, dark, `.deep-scope`): "Faltam R$ X para 12 meses de Y", one block per month for a box that
  covers a bill (`BoxView.coveredValue`), "Guardar" and "+ Caixinha".
- `bills-card.tsx` + `bill-tile.tsx` (`bills`): **tiles** (owner's request, 2026-12-23, back to the 2026-12-20 layout;
  the December design's table was dropped): one tile per bill, items inside their bill's tile, the incomes apart
  ("Abatem antes de dividir") and at the foot the total and "A dividir por 2".
- `purchases-card.tsx` (`buys`): grouped by day with the day's sum, category pills, **each card's total**
  (`getCardTotals`, owner's request, 2026-12-20), "conferida" check. **All purchases are listed and the list scrolls inside the card** (owner's request, 2026-12-23;
  no "Ver as outras" button): beside the goal cards on `lg` it takes their height, stacked it stops at 30rem.
- `month-compare-card.tsx` + `month-compare-table.tsx` (`history`, "Mês a mês"): the last **3** months
  (`COMPARED_MONTHS`) with something, as stacked columns (card, bills and boxes, the bill with items) and a table of
  categories and bills with the difference of the second month against the first (`getComparisonTable` in
  `house-compare.service.ts`, tested). A bill without value in one of the months gets no difference and is named in the
  header (`missing`): counted as zero, it looked like savings. A narrow card hides the oldest month.
- Receipts tab: see "Receipts" in the domain model; it follows the 3/6/12 control, and every card keeps its icon.
  Its background is one of the 12 month landscapes, **drawn at random each time the tab opens** (owner's request,
  2027-01-01; `receipts-backdrop.tsx`): decoration only, fixed behind the cards, using the landing page's ready images
  (`MonthArt`, whose light/dark rules are in `month-art.css` so they work outside the landing page too).

`/workout` (redrawn on 2026-12-31 from the owner's second pair of designs "Treino · claro" and "Treino · escuro";
`app/workout/`, areas `map sheet week chart muscles measures plans history posture guide`). Card titles are sentences
(`CardTitle`).

- **The map** (`map`, owner's request, 2026-12-31; `map-hero.tsx`, `park-map.tsx`, `park-scenery.tsx`): the
  **background of the whole top of the page**, edge to edge and behind the header, fading out right above "Exercícios" and
  "Treinos nesta semana" (in the mockup it was a card). Each sheet is a park: Empurrar the running track, Puxar the courts,
  Perna the way up the hill, Extra the stream. One stop per exercise, one dot per set; the arrow moves along the route as
  sets are logged. A tap on a stop picks the exercise.
  - Drawing: `lib/workout/park/` (pure and always the same; the landing page reuses it), colours `--park-*` in the three
    blocks of `globals.css`. `use-map-frame.ts` measures the free space and `fitPark` fits the route there; on phones the
    map doesn't fit and pans to the current stop, and only the picked stop shows its name (shortened by `shortenName`).
  - Floating on it: `WorkoutHeading` and `PastDayNotice` (`workout-header.tsx`: the month selector, which moves "Últimos
    treinos" and the load chart, "Mês atual", and "Anotando em … / Voltar para hoje"), `sheet-tabs.tsx` (today's marked
    "hoje"), the set card and `session-stats.tsx` (sets done, minutes left, load lifted; `workout-progress.service.ts`,
    tested, computed: 45 s per set plus its rest). Side by side from 1280px, stacked below.
- `sheet-card.tsx` + `sheet-row.tsx` (`sheet`): one row per exercise (last time, today's load with "subir" / "repetir", a
  block per set; a table from `@xl`) and "Antes de começar esta ficha". A tap picks the exercise; below 1280px it scrolls
  to the set card.
- `set-card.tsx` + `set-form.tsx` (inside the map, lime, `id="anotar"`): one set at a time with − / + steppers, what to do today,
  the warm-up, the logged sets ("Apagar última", only with a set logged) and the physio flag. The note field and "Como fazer"
  were removed from it (owner's request, 2026-12-31): don't bring them back; saved notes still show in the history. `rest-countdown.tsx`
  counts the rest inside the card by the clock and vibrates when it ends. Finishing the sets doesn't change the
  exercise by itself ("próximo" does). Its scrollbar is hidden (owner's request, 2026-12-30); the card still scrolls.
- `load-chart-card.tsx` + `load-columns.tsx` (`chart`; owner's request, 2026-12-30, replacing the step line): one rounded
  column per session of the picked exercise (last 8). Height = the load (only the order, not to
  scale), fill = how close the reps are to raising it (`getGoalShare`, tested; full = lime with an arrow), today's
  suggestion as a dashed column. Read-only. Below, "Última vez", "Carga levantada", "Para subir".
- `week-card.tsx` (`week`, dark): the seven days with their sheet and what was done (tapping today or a past day makes
  it the day logged), and "Treino e trabalho" (see "Cross-area readings").
- `measures-card.tsx` + `body-figure.tsx` (`measures`): where to measure on a figure drawn **from the
  measures themselves** (owner's request, 2026-12-30; `getBodyWidths` in `body-shape.service.ts`, tested: typed value, then
  the last ones, then an average; to scale for the owner's 1.78 m, `HEIGHT_CM` in `lib/workout/body.ts` since the app has no height field, so 1 cm barely shows), and a table with the last two
  tape days, today's fields typed in place, the change and "Salvar medidas"; the title and the line under it say the
  change in the picked measure and the weight pace. The header's add button ("Anotar medidas", "Medidas" on phones)
  focuses today's weight field: **there is no measures modal any more**.
  **Goals for the height and wrist** (owner's request, 2026-12-30; `body-goals.service.ts`, tested, computed, never stored): under
  each measure's name ("meta 39 · faltam 4,1") and as a dashed outline on the figure. Waist = 45% of the height (NICE's
  health limit is 50%), weight = top of the healthy BMI band, shoulders = 1.618 × the formula's own waist (70% of the chest), the others by McCallum's
  formula from the wrist (`WRIST_CM`, the owner's 16.5 cm, fixed beside `HEIGHT_CM`): an aesthetic reference, and the card says so.
- `plans-card.tsx` + `plan-column.tsx` (`plans`, "Suas fichas e a semana"): a select per weekday and the four sheets;
  "Editar fichas" changes the sets (1 to 8), removes (with undo, never the last one) and adds exercises.
- `muscles-card.tsx` (`muscles`): one bar per muscle from the week's sheets, a mark at 10; the ones under it are
  amber (owner's request, 2026-12-31) and the two lowest of them are named in the title.
- `history-card.tsx` (`history`): the last 6 trained days (the whole month when another month is picked); opening one
  shows loads and notes.
- Kept against the 2026-12-31 mockup, because the owner had asked for them the day before: the load chart as columns, the
  figure drawn from the measures with its goals, and amber on every muscle under the minimum.
- "Lordose" (`posture`) and "Sistema" (`guide`, `guide-card.tsx`, static text) are not in the design and were kept
  (`collapsible-card.tsx`, start closed, the physio notices outside the scroll).
- Removed with this design (don't bring back unasked): the number cards (Constância, Peso, Cintura, Braço · coxa), the
  "Recordes" card, the estimated-1RM charts, the sets done per muscle this week and the floating rest timer.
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
- Items marked `flag` in the plan (abdominal, serrote) need a physio's clearance (scoliosis): amber, with a badge.

`/investments` (owner's request, 2026-12-08: redone from their design file `Rumo — Investimentos.html`, drawn for the laptop; other sizes are ours):

- **Layout** (redrawn on 2026-12-31 from the owner's designs "Investimentos · claro" and "Investimentos · escuro"): the net
  worth **map is the page's background**, edge to edge, from behind the header down to the cards (`wealth-map.tsx`, with the
  month inside it); then the board (`app/investments/board-layout.ts`: `growth work assets freedom`), the net worth month by month across the whole width, the dark "Seu dinheiro
  trabalhando" (left) beside "Ativos" (right), 4 and 8 columns, `TOP_CARD_CLASS` (both scroll inside with the scrollbar hidden;
  "Ativos" shows compact rows until its card is wide enough for the table; owner's requests), and "Viver de renda"
  across the whole width. The design's limits card was **left out** at the owner's request, and those two cards were
  kept as they were. Phone and tablet are one column. Without assets or savings, there is no "Seu dinheiro trabalhando".
  Only the map is in the first paint. Card titles are `card-title.tsx` sentences.
- **There is no "Estudar" tab** (removed at the owner's request, 2026-12-23, with "Para estudar" and the "Preço teto"
  calculator): don't bring them back. The old "Próximo aporte" card with its study combos (removed at the owner's
  request, 2026-12-29) stays removed too; the lime "Próximo aporte" of the 2026-12-31 design was replaced by the donut the same day (owner's request): don't bring either back. The imported research is shown **only on the dashboard**, as "Onde investir em <mês>" (see the surplus split); the import,
  the table and the ranking (`suggestion.service.ts`, `price-ceiling.service.ts`) are kept. `month-surplus.service.ts`
  stays for the analysis prompt.
- `investments-header.tsx` (over the map): the month selector (the only one on the page), "Mês atual" when away and the
  newest B3 quote's time with "N de M consultas hoje" (brapi usage; Tesouro and crypto are in the footnote of "Ativos"). Warnings and "Tentar de novo" stay
  inside "Ativos".
- `wealth-map.tsx` (the map; `services/investment-map.service.ts`, computed, never stored, with a test): **one island per kind**
  (`getIslands`: reserve, stocks, FIIs, international with the ETFs, gold, crypto, Treasury), whose **area is its value**, with one piece
  of land per asset (at most 9). The islands and their names are not clickable.
  - **There is no contribution simulation** ("E se eu aportar", `contribution-picker.tsx`, with the boat's route and
    arrow from the port to the picked island; removed at the owner's request, 2027-01-01): don't bring them back.
  - `mix-card.tsx` + `mix-donut.tsx` (lime, **beside the sea on `xl`**, under it and full width below; owner's request,
    2026-12-31; `services/portfolio-mix.service.ts`, tested): where today's net worth is, by type (reserve included) or, with a
    type picked in the select or tapped in the list, by asset; at most 8 slices, then "Outros N". The list is the legend and the way
    in: an asset opens its panel, the reserve its form. The class colours are too pale on lime, so `.lime-scope` redefines
    `--asset-*` with darker ones of the same families, chosen to stay apart with colour blindness too. Inside a type the slices are
    shades of its colour, in the list's order.
  - At its foot, six figures (`result-figures.tsx`, owner's request; `services/portfolio-figures.service.ts`, tested,
    computed): invested, profit, capital gain, dividends in 12 months, return and what the reserve yields this month.
    They are **today's**, whatever month or type is selected; while quotes or dividends load they show "–". "Valor
    investido" counts the reserve **at today's balance** (deposits aren't recorded); "Lucro total" is the capital gain, sales
    included, plus the dividends received, and the return is that over everything bought (and a year, once there are 6
    months). There is no return "of the last 12 months": it needs the prices of a year ago, which the app doesn't have.
    The return compared with the CDI and the IPCA was tried here and undone (owner's request, 2026-12-30): don't bring it back.
  - `wealth-stats.tsx`: net worth, share in the reserve and months of bills it covers (the same `getReserve` base as the
    dashboard's "Reserva"); the profit is only in the donut card. Under the map, `MapNote` says how to read it and the month's **contribution** sentence
    (owner's request, 2026-12-20; savings deposits aren't operations, so they don't count).
  - **How it is drawn**: `use-map-frame.ts` measures the backdrop, the free sea (an empty grid cell) and the cards over it;
    `map-scene.ts` turns that into the scene with `lib/scenery/` (pure, shared with the landing page: `archipelago-layout`
    sizes and places the islands, `label-placement` places the names). The colours are the
    `--scene-*` tokens of `app/scenery.css` (`light-dark()`, one line per colour; it isn't a Tailwind theme, so use
    `bg-(--scene-sea)`). From `xl` the cards sit beside the sea; below it, under it, on the coast. Below 1000px of sea the names
    carry only the share. The backdrop is `aria-hidden` and `-z-10`; the names are in a second layer with the
    same box.
- `growth-card.tsx` + `growth-chart.tsx` (`growth`, owner's request, 2026-12-29; left out with the map on 2026-12-31 and brought back the same day; `services/wealth-history.service.ts`, tested,
  computed): the net worth month by month up to the selected one (never past today's), drag to read, with **two filters**
  (6, 12 months or everything, `countWealthMonths`; all types, the reserve or a class, `filterWealth`), not stored. **One line
  per class** (owner's request, 2026-12-30, replacing two stacked areas; `WealthPoint.classes`), each from zero on the same scale, plus
  the savings (dashed) and the total (ink, over a faint area); with one type picked, only its line. The readout above is
  the legend. **With a mouse** (owner's request, 2026-12-30; `scrub.isMouse`) the readout stays on the last month and the pointed one
  shows in a box beside the cursor (`growth-tooltip.tsx`: total, change, types from the highest line down, on the side with more room);
  the line within 28px of the pointer, or whose name is pointed in the legend, stands out and the others fade. Touch and
  keyboard still use the readout. The lines use their own tokens, `--kind-*` in both themes (the `--asset-*` are too pale for a thin line),
  checked in pairs with the `dataviz` validator: revalidate if you change them. The dots and the cursor glide between months (owner's request). Assets are
  **at cost** and the savings are the CDI estimate: each day's prices are kept only since 2026-12-28 (`priceHistory`), so
  the last point differs from "Patrimônio hoje" and the card says why. When the first savings balance falls inside the
  period, the growth in the title is counted from that month (`getWealthGrowth`), because that money wasn't saved at once.
- `work-money-card.tsx` (`work`): the selected month's yield (net, estimated) plus dividends (gross) measured in the
  user's work (`getWorkEquivalent`): one block per workday of the pay cycle, filled bottom-up with no gap between the two;
  under it `dividend-list.tsx` (the month's payments and "Anotar provento") and the footnote with the coverage of the
  fixed expenses. Between them, "Proventos por ano" (`dividend-years.tsx`, owner's request, 2026-12-29; `getDividendYears` in
  `dividend-history.service.ts`, tested): what was received in each year up to today's, whatever month is selected, at most 8 years, only
  with two or more. It **starts folded** (owner's request; not stored) and, folded, keeps the sentence against the year before. There is
  no 12-month dividends chart any more.
- `freedom-card.tsx` (`freedom`, "Viver de renda", owner's request, 2026-12-15; `services/financial-freedom.service.ts`,
  tested): a **road of 80 years** (`income-road.tsx`, `lib/scenery/income-road.ts`; one dot per year) from today to the day the return on the
  net worth reaches **R$ 5.000 a month in today's money** (owner's goal, 2027-01-01; `MONTHLY_INCOME_GOAL`, fixed in the
  service, not a setting: R$ 1.500.000 at 4%), one stop per bill on the way, smallest first, each adding to the ones before (`getFreedomLadder`; the goal is the last step
  and doesn't add to them; if the bills pass it, the road ends at the last bill), lying
  down from 960px of card width and standing up below it. "Aporte por mês" tries other paces (`getPaceOptions`, not
  stored; it starts on today's). `freedom-steps.tsx` says the same in text: time, month, net worth needed, 8 bills and
  "Ver todas", a bill that weighs more than half in amber (`getBiggestBillInsight`). The subtitle has the days of the year already paid (`getCoveredDays`). It opens on **"Só fixos"** (December 2026 design), with "Com parcelas"
  beside it: fixed + installments that go on (`getContinuingInstallments`) + the one-off average of up to 6 months, counted
  from the first month with a fixed or one-off expense in the app (`averageSingleTotal`; `getCurrentStandard`). Target = `monthly × 12 ÷ withdrawal rate` (**4%** default, 5%, 6%, net of inflation); the base
  is assets at quote plus the calendar month's savings. Time uses the fixed "Reserva" expense plus the average **new money** per month over 12 months, purchases minus sales, since buying with the
  money of a sale isn't a contribution (`summarizeContributions`) and a real return (3%, **5%**, 7%); beyond 80 years it says so (`getTimeToGoal`). "Ajustar"
  opens both pills; nothing is stored. It is a simulation, not a recommendation, and leaves out tax on sales. There is
  no level pill, no Coast FIRE and no "Próximos passos" (removed: don't bring them back). The two coverage numbers
  answer different questions (cash received against fixed expenses, in "Seu dinheiro trabalhando"; what the net worth
  would sustain, here): don't word them alike.
- `assets-card.tsx` + `asset-table.tsx` ("Ativos"): the title says what matters most in the result
  (`asset-result.service.ts`, tested). **Each asset's result counts everything** (owner's request, 2026-12-29;
  `getAssetResults`): "No preço" (today's value plus sales minus purchases), "Proventos" (received) and "Resultado", the two
  added up, over everything bought. So the open and sold assets together give the "Lucro total" of the donut card (there is a
  test for it). While dividends load, the result shows "—". **Separated by class**
  (owner's request, 2026-12-23: class heading with icon, share of the net worth and total, each class foldable and
  **starting folded**, owner's request, 2026-12-31; not stored), biggest value first inside each, no sort button; under an ETF's ticker, what it follows (`ETF_DESCRIPTIONS`, a short
  list by ticker: add a new ETF there). It is a **table** from a card width of `@4xl` (columns and
  cells in `asset-result-cells.tsx`; "Preço atual", the price of one share or unit, is a column from `@5xl` and a
  line under what was paid below that; "% do patrimônio", the asset's share of the assets plus the savings, the base of
  the portfolio limits, is a column from `@6xl` and a text under the name below that, in place of the −50% / +50% result bar, which only repeated
  "Em %"; both owner's requests, 2026-12-30) and a compact row below that, then the total with what was paid, the **sold
  assets** (`sold-assets.tsx`: one foldable list, starts folded, best result first, with what each one left) and a footnote
  (what the result is, the estimated tax of selling everything (Tesouro by calendar days, 180/360/720, since the purchase that
  opened the current position: `getPositionStart`), quote dates and sources, typed prices). Positions without a
  current price count at cost. The asset's panel says the same result in one sentence.
- `FoldPanel` (`fold.tsx`) must stay `relative`: without it the `sr-only` texts of a folded list escape the clipping and
  stretch the page, leaving a big empty space at its end.
- **There is no chart against the CDI and the IPCA** (`benchmark-card.tsx`, "Contra o CDI", removed at the owner's request,
  2026-12-29): don't bring it back. CDI and IPCA lines in the net worth month by month were
  tried and undone too (owner's request, 2026-12-30).
- **There is no "Limites" card** (`limits-card.tsx` and `limits-ruler.tsx`, removed at the owner's request, 2026-12-31, and
  left out again when the map came): don't bring it back. The limits still go into the analysis prompt.
- **Portfolio limits** (owner's request 2026-12-07; `getAllocationChecks`, computed for the analysis prompt, no screen shows them; owner's own rules, fixed in
  `ALLOCATION_LIMITS`, not a setting; revised 2026-12-10 at the owner's request, after an AI review): stocks ≤ 30% (a cap, not a target), FIIs ≤ 15%
  (cap on new contributions for this phase), international ≥ 10% (ETFs count as international here, owner's request 2026-12-07, **except gold**:
  `GOLD_TICKERS` in `asset.service.ts`, today `GOLD11`, stays out of the floor and is named under its row with its share,
  `AllocationCheck.excluded`), each single stock ≤ 5%, each single FII ≤ 5%, crypto (all coins together) ≤ 2% (temporary cap).
  **No limit is a reason to sell** (same request): over a cap, stop buying and let contributions elsewhere dilute it; the
  international floor is a contribution goal. Shares are of the **whole net worth** (owner's request, 2026-12-07): the assets'
  value (Treasury included) **plus the CDI savings of the calendar month** (`savings` argument of
  `getAllocationChecks`; the savings belong to no class, they only enlarge the base). Without any open position there
  is nothing to measure, savings alone don't show the limits. The concentration note below still uses the assets only.
  A cap with none of that class counts as met, the international floor does not. The fix is how much is missing, in
  reais, **only as a contribution** (`AllocationFix.contribute`; the old "move/sell" amount was removed on 2026-12-10): for a
  cap, contributions in destinations without a cap (reserve, Treasury, international), so one fix doesn't break another
  limit; when contributing to reserve or Treasury would push international below the floor (`reserveBreaksFloor`), to
  international. In the per-asset checks the contribution is the biggest one's (it solves all). Comparisons have a floating
  point tolerance and fix amounts round **up** to the cent. **Reserve floor** (owner's request 2026-12-09; `getReserveCheck` and `RESERVE_FLOOR_MONTHS` in `overview.service.ts`): not a share of net worth but **months of fixed expenses plus the month's installments** (owner's request, 2026-12-10: installments count while they exist, so the floor drops when they end; `ReserveCheck.monthly`, `withInstallments`) the CDI savings cover, minimum 6 (the usual rule for variable income is 6 to 12; 3 to 6 is for steady income). It uses the same `getReserve` as the dashboard's "Reserva" (its `commitmentMonthly`). The dashboard's "Reserva" card and the surplus stages still count fixed expenses only. There is no floor without fixed expenses. Changing a limit means changing that table and its tests.
- Concentration note (`ConcentrationNote` in `assets-card.tsx`, `getConcentration`): a quiet line when one non-Treasury
  position is 30% or more of the assets' value, and only with 4+ positions (3 equal ones are already 33% each).

Rules: one y-axis per chart (income shares the money axis). Colour meaning is fixed: `accent` (dark green) = fixed,
`parcel` (mid green) = installments, `single` (periwinkle) = one-off expenses, `ink` = income. Surplus/shortfall (always
with sign, direction or icon too) uses `good` for **text**, `surplus` for strokes, `lime` for fills (text on lime is
`text-on-lime`) and `bad` (amber) for shortfall. The greens are the owner's design and are **close on purpose**: the
`dataviz` validator flags dark-theme parcel/surplus and the palest colours as hard to tell apart, and lime and mid
green as low contrast on white. So colour never carries meaning alone here: keep the 2px gaps between stacked fills,
written values and a legend (or a readout that works as one) whenever there are two or more series. `single` is not in
the design (it has no one-off expenses); it was chosen to stand apart from the greens. Revalidate if you change them.
The December 2026 designs added tokens in both themes: `--track`, `--chart-soft`, `--bad-soft`, the class colours `--asset-*`
with `--on-asset`, and `--on-ink-accent`; the tinted cards use `.lime-scope` and `.deep-scope`. On `/house` the person
colours are pink and blue. Axis/month labels come from `chart-parts.tsx` (a year only goes under a named month, never touching the previous one).

## Landing page

`/` (owner's request, 2026-12-19; redrawn in December 2026 from the owner's designs "Landing · claro" and "Landing ·
escuro"): `app/page.tsx` → `app/_landing/landing-page.tsx`. Public, for signed-out visitors only (the proxy sends a
signed-in user to their mode's home; without a session cookie it doesn't even ask Supabase), and it reads **no data**:
every number and name is made up (`landing-data.ts` and the sections), around a fixed example month, **December 2026**.
It uses the app's tokens in both themes, sits outside `AppFrame` (own header, no dock), is 1440px wide at most and has no
sticky bar on phones. Sections, in order: header (logo, section pills, theme, "Entrar" from `sm`, "Começar grátis"; the
pills go to a second row below `lg` and scroll there), the headline with **the month as a map** (redrawn 2026-12-31 from
the owner's new designs; `month-explorer.tsx`: "Faça a conta do seu mês", three sliders → the salary route in `month-map.tsx`,
dark up to the day the bills are paid, lime after it, one dot per work day), "Cada mês tem o seu mapa" (`month-gallery.tsx`,
12 months; a tap changes the map above; it replaced "Mesma hora, mesmo trabalho"), "Um lançamento por dia"
(`daily-section.tsx`), "Contas, parcelas e os próximos 12 meses" (`months-section.tsx`, `projection-chart.tsx`: two rows of
six on phones, never a horizontal scroll), the house (`#casa`, a street per expense that fills with each purchase),
investments (`#investir`, one island per type, its area is its value; no route, arrow or contribution simulation, as on `/investments`), the workout
(`#treino`, a park per sheet, one step per set), the two plans, the questions and the final call.
**The maps reuse the pages' own drawings** (`lib/salary-map`, `lib/house-map`, `lib/scenery`, `lib/workout/park`): don't copy
them here. `map-stage.tsx` holds the frame (from `xl` the cards float over the map; below it the map is a window centred on a
focus point and the cards go under it) and `map-marks.tsx` the route, arrow, flag and labels. The 12 month landscapes are
**drawn at build time** as SVG files (`app/assets/landing/[file]/route.ts`, `month-landscapes.ts`; one per month and theme,
under `/assets/` because the proxy skips it), so the browser gets images and the route, not the drawing code; the other
three maps load when they come near the window (`use-near-viewport.ts`). While signed in, open
`http://landing.localhost:3000/` to see the page: that host doesn't get the session cookie.
The maths is in `services/landing-simulator.service.ts` (tested; work days are the weekdays minus
`lib/holidays.ts`, not the pay cycle). Every "começar"/"criar conta"/"testar"
link goes to `/signup` (`START_HREF` in `landing-ui.tsx`) and "Entrar" to `/login`. **There is no billing**, and there
are no privacy, terms or contact pages, so no links to them.
Copy about features must match what the app does, even where the design says otherwise (the surplus split is the app's
`SURPLUS_BUCKET_LABELS` and can't be edited; the investment limits show on no screen, only in the AI analysis, so the
page doesn't mention them; owner's request, 2027-01-01).

## Layout and visual design

- The look follows the owner's design files (`Rumo.html`, green version; since December 2026, the mockups of Painel,
  Investimentos and Casa in light and dark, which win on layout, while numbers and rules come from the services): white or near-black green surfaces straight on the page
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
  because half a screen narrower than that squeezes the expense names. **The first two
  cards** of Investimentos and Treino (right under their maps; Painel and Casa open with a map too, and the cards under it keep their own sizes) are **always the same size on `lg` and up** (owner's request,
  2026-12-23): 8 and 4 columns, 43rem tall (`TOP_CARD_CLASS`; what doesn't fit scrolls inside the card, so design their
  content to fit, and give their skeletons the same height). There
  is no ultrawide size: the content stops at 1620px. The areas of each page are in its section; a new card needs a name
  in every size of its page's `BOARD` and a line in the view's `present` set (inside `showRest` if it is below the first ones). Rows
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
  lançamento" on the personal pages (`/house` reads "Nova compra", "Compra" below 400px; "Novo" below `lg`, also on phones, where the page pills moved to the bottom bar and the header only holds the logo, this
  button and the account menu); `addLabel` is its `title`. It is **always drawn**: with no page action registered (loading, first visit to a page) it is disabled
  but looks the same, so the header doesn't blink. There is no second header button: the old "Lançar hoje" one is not in the design, and the card of
  the same name is over the dashboard's map.
  **Floating page menu** (owner's request, 2026-12-09; `floating-page-nav.tsx`, mounted by `AppHeader`): the header's
  page pills "become" floating: when they reach the top of the window (12px) a copy of the menu takes their exact place (the
  same flat pill, with a shadow to lift it off the cards; no glass) and
  stays pinned there while the header's own pills fade out (`data-nav-floating` on the header, `globals.css`); scrolling
  back up reverses it, so the two are never both visible. The copy stays mounted and is `inert` while hidden. It
  lands exactly on the header's (no slide on entry), and every `PageNav` shares the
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
    already has a typed value), the amount big on phones, and "A B3 previa 30 × R$ 0,095 = R$ 2,85" with a "Usar esse
    valor" button (`getFetchedDividend`: B3's figure **ignoring** what was typed, so it is still shown after typing).
    Below, the month's total with the typed value hatched; it needs the month's payments and the B3 events from the card.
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
  pill that slides to the current page. Only the dock is glass.
- **First paint on the phone**: the top cards render first and the others follow right after (`use-after-first-paint.ts`,
  ~25% lower LCP on a throttled phone). New cards below the top row go inside that `showRest` block.
- `/investments`, `/house` and `/workout` use the same board (see above). "Novo ativo", "Nova compra" and "Novo gasto"
  are the header's add button.
- Page width: **max 1620px**, centred (owner's request, 2026-12-16, to use more of the sides; it was 1440px). The wrapper is inside
  `main` in `AppFrame` (`components/layout/app-frame.tsx`, rendered by `app/layout.tsx`) and holds the header and the page; `main` keeps the side padding
  (`clamp(16px, 2vw, 48px)`). The floating page menu, dock and side panel are fixed to the window and don't follow it.
- **The map tops of the four pages are the same height from `xl`** (owner's request, 2026-12-31): the floating cards start
  where Painel's lime card does (160px), the bottom card ends where its arrival card does (window height − 24px) and the
  cards below start at the same place (window height + 40px). Each page gets there with its own `calc(100svh-…)`
  (`board-layout.ts` on Painel, `wealth-map.tsx`, `map-hero.tsx`, `house/map-layout.ts`) and the skeletons follow:
  changing one means measuring the four. From `xl` the lime card is also 588px tall on all four (what doesn't fit
  scrolls inside it, without a scrollbar) and the bottom card 900px wide, on the right (`MAP_SIDE_CARD_CLASS` and
  `MAP_BOTTOM_CARD_CLASS` in `lib/board.ts`).
- **Sizes**: cards have 24px radius on phones and 28px from `sm`, padding from 18px to 32px; card titles are 19–22px
  sentences with an icon (`CardTitle`, which requires `icon`; Lordose and Sistema on `/workout` use their own heading),
  body 13–15px, headline numbers up to 72px, nothing under 10px (font sizes were reduced at the owner's request,
  2026-12-23: don't go back up). Buttons are 44px pills; visual controls may be smaller, but extend their touch area (see `ToggleCheck`). Inputs
  stay at 16px (smaller makes iOS zoom).
- **Cards are flat**: `bg-surface` with **no border** and no shadow (the page background separates them; December 2026
  designs), no idle motion. A floating look with a slow bob was tried on 2026-12-07 and removed at the owner's request
  (it made the text blurry): don't bring it back. Tinted cards: the lime one (`.lime-scope bg-lime text-ink`, the page's
  main action) and the dark one (`.deep-scope` / `bg-deep text-on-deep`); the scopes retone the tokens inside them.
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
  with a size from data (bars, bands, ruler segments) carries `motion-size` so it grows to the new value
  when the month changes. `BigMoney` counts up to a new value (`use-tweened-number.ts`); readouts that follow the
  finger pass `instant`. The side panel plays an exit animation when closed by the X, Esc or the backdrop (a form that
  closes itself after saving still closes at once). The theme switch uses the View Transitions API (`setThemePreference`): from the `ThemeToggle` button (owner's request, 2026-12-21) the new theme is revealed in a **circle that grows from the button's centre** (`theme-reveal` class + a `clip-path` animation on `::view-transition-new(root)`, `globals.css`); without an origin point it cross-dissolves, and a temporary `theme-fade` class on `<html>` is the fallback without the API. `prefers-reduced-motion` turns it all off; keep it that way.
- Light gamification: the work tiles on `/investments` and the blocks of the reserve and boxes cards. Copy is pt-BR, sentence case.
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
