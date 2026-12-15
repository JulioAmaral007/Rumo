-- Rumo: acrescenta as sugestões de compra (a pesquisa mensal: top 5 de ações, FIIs, ETFs e renda fixa) a um banco
-- que já existe. Cole no SQL Editor e execute uma vez, ANTES de abrir a versão nova do app: sem a tabela, os dados
-- não carregam. Depois, rode de novo o `replace-data.sql`, para a importação de backup incluir as sugestões.
-- Num projeto novo, não precisa: o `schema.sql` já cria a tabela.

begin;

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

commit;
