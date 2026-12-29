-- Rumo: acrescenta o histórico de preços dos ativos a um
-- banco que já existe. Cole no SQL Editor e execute; pode rodar de novo. Depois, rode outra vez o `replace-data.sql`
-- (o backup passa a incluir o histórico) e o `add-app-data.sql` (o app passa a ler a tabela), nesta ordem.
-- Até os três rodarem, o app funciona como antes, só sem a linha. Num projeto novo o `schema.sql` já cria a tabela.

begin;

-- Uma linha por dia em que a página de investimentos foi aberta: `prices` é { "PETR4": 38.5 }, o preço usado no dia.
create table if not exists public.price_history (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  prices jsonb not null check (jsonb_typeof(prices) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

drop trigger if exists set_updated_at on public.price_history;
create trigger set_updated_at before update on public.price_history
  for each row execute function public.set_updated_at();

alter table public.price_history enable row level security;

revoke all on public.price_history from anon, authenticated;
grant select, insert, update, delete on public.price_history to authenticated;

drop policy if exists "own rows" on public.price_history;
create policy "own rows" on public.price_history for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
