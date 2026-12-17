-- Rumo: acrescenta a página Casa (contas divididas, cartão da casa e caixinhas) a um banco que já existe. Cole no SQL
-- Editor e execute uma vez, ANTES de abrir a versão nova do app: sem as tabelas, os dados não carregam. Depois, rode de
-- novo o `replace-data.sql`, para a importação de backup incluir a casa.
-- Num projeto novo, não precisa: o `schema.sql` já cria as tabelas.

begin;

-- Uma linha por conta. `paid`: { "YYYY-MM": [0, 1] }, quem já pagou a parte do mês.
create table public.house_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  person_a text not null check (char_length(person_a) <= 30 and btrim(person_a) <> ''),
  person_b text not null check (char_length(person_b) <= 30 and btrim(person_b) <> ''),
  goal_market numeric(10, 2) not null check (goal_market > 0),
  goal_meat numeric(10, 2) not null check (goal_meat > 0),
  goal_fuel numeric(10, 2) not null check (goal_fuel > 0),
  weekly_limit numeric(10, 2) not null check (weekly_limit > 0),
  paid jsonb not null default '{}'::jsonb check (jsonb_typeof(paid) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Contas e entradas. Item de outra conta some junto com ela.
create table public.house_bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  flow text not null check (flow in ('expense', 'income')),
  name text not null check (char_length(name) <= 60 and btrim(name) <> ''),
  parent_id uuid references public.house_bills (id) on delete cascade,
  is_variable boolean not null,
  start_month public.month_key not null,
  end_month public.month_key,
  amounts jsonb not null default '{}'::jsonb check (public.is_month_amounts(amounts, true)),
  overrides jsonb not null default '{}'::jsonb check (public.is_month_amounts(overrides, true)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint house_bills_end_after_start check (end_month >= start_month)
);

create table public.house_purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  category text not null check (category in ('market', 'meat', 'fuel', 'installment', 'other')),
  amount numeric(12, 2) not null check (amount > 0),
  note text not null default '' check (char_length(note) <= 60),
  installments smallint not null default 1 check (installments between 1 and 48),
  checked_months public.month_key[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- `entries`: [{ id, month, date, amount }], o que se guardou (ou, negativo, retirou).
create table public.house_boxes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 40 and btrim(name) <> ''),
  opening_balance numeric(12, 2) not null default 0 check (opening_balance >= 0),
  target numeric(12, 2) check (target > 0),
  covers_bill_id uuid,
  entries jsonb not null default '[]'::jsonb check (jsonb_typeof(entries) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index house_bills_user_id_idx on public.house_bills (user_id);
create index house_bills_parent_id_idx on public.house_bills (parent_id);
create index house_purchases_user_id_day_idx on public.house_purchases (user_id, day);
create index house_boxes_user_id_idx on public.house_boxes (user_id);

create trigger set_updated_at before update on public.house_settings
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_bills
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_purchases
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_boxes
  for each row execute function public.set_updated_at();

alter table public.house_settings enable row level security;
alter table public.house_bills enable row level security;
alter table public.house_purchases enable row level security;
alter table public.house_boxes enable row level security;

revoke all on public.house_settings, public.house_bills, public.house_purchases, public.house_boxes
  from anon, authenticated;
grant select, insert, update, delete
  on public.house_settings, public.house_bills, public.house_purchases, public.house_boxes
  to authenticated;

create policy "own rows" on public.house_settings for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.house_bills for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.house_purchases for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.house_boxes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
