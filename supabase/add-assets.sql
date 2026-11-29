-- Rumo: acrescenta os ativos de mercado (ações, FIIs, ETFs e Tesouro Direto) a um banco que já existe.
-- Cole no SQL Editor e execute uma vez, ANTES de abrir a versão nova do app: sem a tabela, os dados não carregam.
-- Depois, rode de novo o `replace-data.sql`, para a importação de backup incluir os ativos.
-- Num projeto novo, não precisa: o `schema.sql` já cria a tabela.

begin;

create table public.assets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  asset_class text not null check (asset_class in ('stock', 'fii', 'etf', 'treasury')),
  -- O código na B3; no Tesouro, o nome do título.
  ticker text not null check (char_length(ticker) <= 60 and btrim(ticker) <> ''),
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

create trigger set_updated_at before update on public.assets
  for each row execute function public.set_updated_at();

alter table public.assets enable row level security;

revoke all on public.assets from anon, authenticated;
grant select, insert, update, delete on public.assets to authenticated;

create policy "own rows" on public.assets for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
