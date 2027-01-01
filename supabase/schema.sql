-- Rumo: banco de dados no Supabase.
-- Para um projeto ainda sem estas tabelas: cole tudo no SQL Editor e execute uma vez.
--
-- Segue o que o app guarda hoje no localStorage:
--   rumo:expenses    → expenses
--   rumo:income      → user_settings (valor da hora e jornada) + work_days (cada dia lançado)
--   rumo:investments → user_settings (CDI e percentual) + investments
--   rumo:assets      → assets (ações, FIIs, ETFs, Tesouro Direto, criptoativos e internacionais)
--   treino           → workout_logs (cargas) + body_measures (medidas do corpo)
--   sugestões        → buy_suggestions (a pesquisa mensal de ações, FIIs, ETFs e renda fixa)
--   preços           → price_history (o preço de cada ativo por dia)
--
-- Meses são "YYYY-MM", como no app. Dinheiro é numeric com 2 casas.

begin;

-- ---------------------------------------------------------------------------------------------------------------
-- Tipos e funções

create domain public.month_key as text
  check (value ~ '^[0-9]{4}-(0[1-9]|1[0-2])$');

-- `true` para um objeto { "YYYY-MM": valor }, com valores positivos (ou zero, se `allow_zero`).
create function public.is_month_amounts(map jsonb, allow_zero boolean)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(map) <> 'object' then false
    else not exists (
      select 1
      from jsonb_each(map) as entry
      where entry.key !~ '^[0-9]{4}-(0[1-9]|1[0-2])$'
        or case
             when jsonb_typeof(entry.value) <> 'number' then true
             when allow_zero then entry.value::numeric < 0
             else entry.value::numeric <= 0
           end
    )
  end
$$;

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

-- ---------------------------------------------------------------------------------------------------------------
-- Ajustes de cada usuário. Sem a linha, o app usa os mesmos padrões.

create table public.user_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  hourly_rate numeric(10, 2) not null default 24 check (hourly_rate > 0),
  hours_per_day numeric not null default 8 check (hours_per_day > 0 and hours_per_day <= 24),
  cdi_rate numeric not null default 13.65 check (cdi_rate > 0 and cdi_rate <= 100),
  cdi_percent numeric not null default 115 check (cdi_percent > 0 and cdi_percent <= 1000),
  -- Quando o ciclo do salário fecha: { closingDays: { "YYYY-MM": dia }, ends: { "YYYY-MM": "YYYY-MM-DD" } }.
  pay_cycle jsonb not null default '{}'::jsonb check (jsonb_typeof(pay_cycle) = 'object'),
  -- A semana e as fichas do treino, quando a pessoa mexeu nelas: { week, sheets, custom }.
  workout_plan jsonb check (jsonb_typeof(workout_plan) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------------------------------------------------
-- Dias lançados. Dia sem linha = sem lançamento; amount = 0 = não trabalhou.
-- "Nunca um dia futuro" fica no app: o banco não sabe o fuso de quem lança.

create table public.work_days (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  -- Calculado das horas com o valor da hora do momento, e guardado: um reajuste não muda dias antigos.
  amount numeric(12, 2) not null check (amount >= 0),
  -- Nulos nos lançamentos antigos, feitos em valor.
  morning_minutes integer check (morning_minutes between 0 and 1440),
  afternoon_minutes integer check (afternoon_minutes between 0 and 1440),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day),
  constraint work_days_hours_together check ((morning_minutes is null) = (afternoon_minutes is null)),
  constraint work_days_up_to_24h check (morning_minutes + afternoon_minutes <= 1440)
);

-- ---------------------------------------------------------------------------------------------------------------
-- Gastos: um registro por gasto ou por compra. As ocorrências de cada mês são calculadas pelo app.

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('fixed', 'installment', 'single')),
  name text not null check (char_length(name) <= 60 and btrim(name) <> ''),
  -- No parcelado, o mês da parcela 1.
  start_month public.month_key not null,
  -- Último mês em que conta, quando foi encerrado antes.
  end_month public.month_key,
  paid_months public.month_key[] not null default '{}'
    check (array_position(paid_months::text[], null) is null),
  -- Parcelado: valor de cada parcela. Avulso: o valor. Fixo: nulo.
  amount numeric(12, 2) check (amount > 0),
  installments smallint check (installments between 1 and 120),
  -- Só no fixo. amounts: valor que passa a valer a partir de cada mês; overrides: valor de um mês só.
  amounts jsonb check (public.is_month_amounts(amounts, false)),
  overrides jsonb check (public.is_month_amounts(overrides, false)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Exclusão lógica ("Excluir de todos os meses", com desfazer).
  deleted_at timestamptz,
  constraint expenses_end_after_start check (end_month >= start_month),
  constraint expenses_fields_by_kind check (
    case kind
      when 'fixed' then
        amount is null and installments is null
        and amounts is not null and overrides is not null
        -- O fixo sempre tem um valor no primeiro mês.
        and amounts ? start_month::text
      when 'installment' then
        amount is not null and installments is not null
        and amounts is null and overrides is null
      else
        amount is not null and installments is null
        and amounts is null and overrides is null
    end
  )
);

create index expenses_user_id_idx on public.expenses (user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Valores guardados. balances: quanto havia no começo de cada mês informado; o resto é estimado pelo app.

create table public.investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) <= 60 and btrim(name) <> ''),
  balances jsonb not null
    check (public.is_month_amounts(balances, true) and balances <> '{}'::jsonb),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index investments_user_id_idx on public.investments (user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Ativos de mercado: um registro por papel ou título. Posição, preço médio e proventos são calculados pelo app.

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_class text not null check (asset_class in ('stock', 'fii', 'etf', 'treasury', 'crypto', 'international')),
  -- O código na B3; no Tesouro, o nome do título.
  ticker text not null check (char_length(ticker) <= 60 and btrim(ticker) <> ''),
  -- Só nos internacionais: ação, ETF ou BDR. Nulo nos demais (e nos cadastrados antes de existir).
  international_kind text check (international_kind in ('stock', 'etf', 'bdr')),
  -- Compras e vendas: [{ id, date, type, quantity, price }]. O formato de cada uma é conferido pelo app.
  operations jsonb not null
    check (case when jsonb_typeof(operations) = 'array' then jsonb_array_length(operations) > 0 else false end),
  -- { price, date }, ou nulo.
  manual_price jsonb check (jsonb_typeof(manual_price) = 'object'),
  -- Proventos anotados à mão: { "YYYY-MM": total do mês }.
  manual_dividends jsonb not null default '{}'::jsonb
    check (public.is_month_amounts(manual_dividends, false)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index assets_user_id_idx on public.assets (user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- updated_at

create trigger set_updated_at before update on public.user_settings
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.work_days
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.expenses
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.investments
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.assets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------------------------------------------
-- Acesso: só quem entrou, e só às próprias linhas. A chave publicável vai para o navegador, então é isto
-- que protege os dados.

alter table public.user_settings enable row level security;
alter table public.work_days enable row level security;
alter table public.expenses enable row level security;
alter table public.investments enable row level security;
alter table public.assets enable row level security;

revoke all on public.user_settings, public.work_days, public.expenses, public.investments, public.assets
  from anon, authenticated;
grant select, insert, update, delete
  on public.user_settings, public.work_days, public.expenses, public.investments, public.assets
  to authenticated;

create policy "own rows" on public.user_settings for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.work_days for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.expenses for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.investments for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.assets for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Treino. workout_logs: um registro por exercício e dia: as séries (`sets`, [{ "kg": 30, "reps": 8 }, ...]), a
-- anotação e, em `kg` e `reps`, a série mais pesada (o id do exercício é o do plano do app, como "pe-extensora"). body_measures: as medidas do corpo de cada dia, em
-- { "weight": 72.4, "waist": 80, ... }; as chaves são conferidas pelo app.

create function public.is_positive_numbers(map jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case
    when jsonb_typeof(map) <> 'object' then false
    else not exists (
      select 1
      from jsonb_each(map) as entry
      where case
              when jsonb_typeof(entry.value) <> 'number' then true
              else entry.value::numeric <= 0
            end
    )
  end
$$;

create table public.workout_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  exercise text not null check (char_length(exercise) between 1 and 60),
  day date not null,
  kg numeric(7, 2) check (kg between 0 and 1000),
  reps smallint check (reps between 0 and 1000),
  sets jsonb check (jsonb_typeof(sets) = 'array'),
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise, day),
  constraint workout_logs_not_empty check (kg is not null or reps is not null or note is not null)
);

create table public.body_measures (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  measures jsonb not null check (public.is_positive_numbers(measures) and measures <> '{}'::jsonb),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create trigger set_updated_at before update on public.workout_logs
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.body_measures
  for each row execute function public.set_updated_at();

alter table public.workout_logs enable row level security;
alter table public.body_measures enable row level security;

revoke all on public.workout_logs, public.body_measures from anon, authenticated;
grant select, insert, update, delete on public.workout_logs, public.body_measures to authenticated;

create policy "own rows" on public.workout_logs for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "own rows" on public.body_measures for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Sugestões de compra.
-- Uma linha por mês: `items` é a lista de candidatos (conferida pelo app).
create table public.buy_suggestions (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month public.month_key not null,
  researched_at date not null,
  items jsonb not null check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, month)
);

create trigger set_updated_at before update on public.buy_suggestions
  for each row execute function public.set_updated_at();

alter table public.buy_suggestions enable row level security;

revoke all on public.buy_suggestions from anon, authenticated;
grant select, insert, update, delete on public.buy_suggestions to authenticated;

create policy "own rows" on public.buy_suggestions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- Histórico de preços dos ativos.
-- Uma linha por dia em que a página de investimentos foi aberta: `prices` é { "PETR4": 38.5 }, o preço usado no dia.
create table public.price_history (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  prices jsonb not null check (jsonb_typeof(prices) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create trigger set_updated_at before update on public.price_history
  for each row execute function public.set_updated_at();

alter table public.price_history enable row level security;

revoke all on public.price_history from anon, authenticated;
grant select, insert, update, delete on public.price_history to authenticated;

create policy "own rows" on public.price_history for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- A casa dividida (a conta própria da casa).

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

-- Uma linha por nota (lida da foto, pela IA). `items`: [{ code, name, quantity, unit, unitPrice, total }]. Apagar a
-- compra apaga a nota; a chave de acesso (44 dígitos) é única por conta, então a mesma nota não entra duas vezes. Ela
-- é opcional: numa nota rasgada ou apagada pode não dar para ler (nulos não se repetem entre si no `unique`).
create table public.house_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  purchase_id uuid not null references public.house_purchases (id) on delete cascade,
  access_key text check (access_key ~ '^[0-9]{44}$'),
  store_name text not null check (char_length(store_name) between 1 and 80),
  store_cnpj text not null default '' check (char_length(store_cnpj) <= 18),
  day date not null,
  total numeric(12, 2) not null check (total > 0),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, access_key)
);

create index house_bills_user_id_idx on public.house_bills (user_id);
create index house_bills_parent_id_idx on public.house_bills (parent_id);
create index house_purchases_user_id_day_idx on public.house_purchases (user_id, day);
create index house_boxes_user_id_idx on public.house_boxes (user_id);
create index house_receipts_user_id_day_idx on public.house_receipts (user_id, day);
create index house_receipts_purchase_id_idx on public.house_receipts (purchase_id);

create trigger set_updated_at before update on public.house_settings
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_bills
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_purchases
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_boxes
  for each row execute function public.set_updated_at();
create trigger set_updated_at before update on public.house_receipts
  for each row execute function public.set_updated_at();

alter table public.house_settings enable row level security;
alter table public.house_bills enable row level security;
alter table public.house_purchases enable row level security;
alter table public.house_boxes enable row level security;
alter table public.house_receipts enable row level security;

revoke all on public.house_settings, public.house_bills, public.house_purchases, public.house_boxes,
  public.house_receipts from anon, authenticated;
grant select, insert, update, delete
  on public.house_settings, public.house_bills, public.house_purchases, public.house_boxes, public.house_receipts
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

create policy "own rows" on public.house_receipts for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------------------------------------------------
-- A casa aberta por uma conta pessoal. O vínculo entre as contas se cria com o comando do fim de `add-house-link.sql`.

-- Quem pode abrir a casa de outra conta. `person`: a posição de quem lê em "Quem divide as contas" (0 = primeira pessoa,
-- 1 = segunda). `start_month`: o primeiro mês em que a parte da casa entra nos gastos dela.
create table public.house_links (
  viewer_id uuid primary key references auth.users (id) on delete cascade,
  house_id uuid not null references auth.users (id) on delete cascade,
  person smallint not null check (person in (0, 1)),
  start_month public.month_key not null,
  created_at timestamptz not null default now(),
  constraint house_links_other_account check (viewer_id <> house_id)
);

create index house_links_house_id_idx on public.house_links (house_id);

-- Sem policy e sem grant, de propósito: pela API ninguém lê nem cria vínculo (criar um daria acesso à casa de outra
-- conta). Só se mexe nesta tabela pelo SQL Editor.
alter table public.house_links enable row level security;
revoke all on public.house_links from anon, authenticated;

-- A casa ligada à conta de quem chama, ou null: vem à parte das linhas da própria conta.
create or replace function public.get_linked_house()
returns jsonb
language sql
stable
security definer -- lê linhas de outra conta: por isso tudo aqui passa pelo vínculo de `auth.uid()`
set search_path = ''
as $$
  select jsonb_build_object(
    'house_id', link.house_id,
    'person', link.person,
    'start_month', link.start_month,
    'house_bills', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, flow, name, parent_id, is_variable, start_month, end_month, amounts, overrides, created_at
        from public.house_bills
        where user_id = link.house_id
      ) t
    ),
    'house_purchases', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, day, category, amount, note, installments, checked_months, created_at
        from public.house_purchases
        where user_id = link.house_id
      ) t
    ),
    'house_receipts', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, purchase_id, access_key, store_name, store_cnpj, day, total, items, created_at
        from public.house_receipts
        where user_id = link.house_id
      ) t
    ),
    'house_boxes', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, name, opening_balance, target, covers_bill_id, entries, created_at
        from public.house_boxes
        where user_id = link.house_id
      ) t
    ),
    'house_settings', (
      select to_jsonb(t)
      from (
        select person_a, person_b, goal_market, goal_meat, goal_fuel, weekly_limit, paid
        from public.house_settings
        where user_id = link.house_id
      ) t
    )
  )
  from public.house_links as link
  where link.viewer_id = (select auth.uid())
$$;

revoke execute on function public.get_linked_house() from public, anon;
grant execute on function public.get_linked_house() to authenticated;

-- O id da casa ligada à conta de quem chama, ou null. As policies e o proxy usam: a tabela do vínculo não tem grant.
create or replace function public.linked_house_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select house_id from public.house_links where viewer_id = (select auth.uid())
$$;

revoke execute on function public.linked_house_id() from public, anon;
grant execute on function public.linked_house_id() to authenticated;

-- A conta ligada abre a página Casa: lê e escreve nas linhas da conta da casa, além das próprias ("own rows").
drop policy if exists "linked account" on public.house_settings;
create policy "linked account" on public.house_settings for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_bills;
create policy "linked account" on public.house_bills for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_purchases;
create policy "linked account" on public.house_purchases for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_receipts;
create policy "linked account" on public.house_receipts for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_boxes;
create policy "linked account" on public.house_boxes for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

-- ---------------------------------------------------------------------------------------------------------------
-- Gravações da casa que mudam só um pedaço da linha: dois celulares ao mesmo tempo não apagam o lançamento um do outro.
-- Mesmo conteúdo de `add-house-writes.sql`.

-- Marca (ou desmarca) que a pessoa pagou a parte do mês. Recebe o estado final, e não "inverter": repetir não desfaz.
-- `house_id` nulo é a casa da própria conta. Devolve `false` quando a casa ainda não tem a linha de ajustes.
create or replace function public.set_house_paid(
  house_id uuid, paid_month public.month_key, person integer, is_paid boolean
)
returns boolean
language sql
security invoker -- vale a row level security de quem chama: a própria casa ou a ligada
set search_path = ''
as $$
  with saved as (
    update public.house_settings as s
    set paid = jsonb_set(s.paid, array[paid_month::text], (
      select coalesce(jsonb_agg(payer.position order by payer.position), '[]'::jsonb)
      from (
        select entry.value::integer as position
        from jsonb_array_elements_text(coalesce(s.paid -> paid_month::text, '[]'::jsonb)) as entry
        where entry.value::integer <> person
        union
        select person where is_paid
      ) as payer
    ))
    where s.user_id = coalesce(house_id, (select auth.uid())) and person in (0, 1)
    returning 1
  )
  select exists (select 1 from saved)
$$;

-- Acrescenta um depósito (ou, negativo, uma retirada) à caixinha. Devolve `false` se ela não existe mais.
create or replace function public.add_house_box_entry(
  box_id uuid, entry_id uuid, entry_month public.month_key, entry_date date, entry_amount numeric
)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with saved as (
    update public.house_boxes as box
    set entries = box.entries || jsonb_build_array(
      jsonb_build_object('id', entry_id, 'month', entry_month, 'date', entry_date, 'amount', entry_amount)
    )
    where box.id = box_id
    returning 1
  )
  select exists (select 1 from saved)
$$;

revoke execute on function public.set_house_paid(uuid, public.month_key, integer, boolean) from public, anon;
grant execute on function public.set_house_paid(uuid, public.month_key, integer, boolean) to authenticated;
revoke execute on function public.add_house_box_entry(uuid, uuid, public.month_key, date, numeric) from public, anon;
grant execute on function public.add_house_box_entry(uuid, uuid, public.month_key, date, numeric) to authenticated;

-- ---------------------------------------------------------------------------------------------------------------
-- Todos os dados da conta numa requisição só (o app abre com ela). Mesmo conteúdo de `add-app-data.sql`.

create or replace function public.get_app_data()
returns jsonb
language sql
stable
security invoker -- vale a row level security de quem chama: só as linhas da própria conta
set search_path = ''
as $$
  select jsonb_build_object(
    'expenses', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, kind, name, start_month, end_month, paid_months, amount, installments, amounts, overrides,
          created_at, updated_at, deleted_at
        from public.expenses
      ) t
    ),
    'work_days', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]'::jsonb)
      from (select day, amount, morning_minutes, afternoon_minutes from public.work_days) t
    ),
    'investments', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (select id, name, balances, created_at from public.investments) t
    ),
    'assets', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, asset_class, ticker, international_kind, operations, manual_price, manual_dividends, created_at
        from public.assets
      ) t
    ),
    'workout_logs', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.exercise), '[]'::jsonb)
      from (select exercise, day, kg, reps from public.workout_logs) t
    ),
    'body_measures', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]'::jsonb)
      from (select day, measures from public.body_measures) t
    ),
    'buy_suggestions', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.month), '[]'::jsonb)
      from (select month, researched_at, items from public.buy_suggestions) t
    ),
    'price_history', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]'::jsonb)
      from (select day, prices from public.price_history) t
    ),
    'user_settings', (
      select to_jsonb(t)
      from (select hourly_rate, hours_per_day, cdi_rate, cdi_percent, pay_cycle from public.user_settings) t
    ),
    'house_bills', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, flow, name, parent_id, is_variable, start_month, end_month, amounts, overrides, created_at
        from public.house_bills
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_purchases', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, day, category, amount, note, installments, checked_months, created_at
        from public.house_purchases
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_receipts', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, purchase_id, access_key, store_name, store_cnpj, day, total, items, created_at
        from public.house_receipts
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_boxes', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, name, opening_balance, target, covers_bill_id, entries, created_at
        from public.house_boxes
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_settings', (
      select to_jsonb(t)
      from (
        select person_a, person_b, goal_market, goal_meat, goal_fuel, weekly_limit, paid
        from public.house_settings
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'linked_house', public.get_linked_house()
  )
$$;

revoke execute on function public.get_app_data() from public, anon;
grant execute on function public.get_app_data() to authenticated;

commit;
