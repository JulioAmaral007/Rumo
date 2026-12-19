-- Rumo: acrescenta as notas fiscais lidas na página Casa (cada nota liga os itens a uma compra do cartão). Cole no SQL
-- Editor e execute uma vez, ANTES de abrir a versão nova do app: sem a tabela, os dados da casa não carregam. Depois,
-- rode de novo o `replace-data.sql`, para a importação de backup incluir as notas.
-- Num projeto novo, não precisa: o `schema.sql` já cria a tabela.

begin;

-- Uma linha por nota. `items`: [{ code, name, quantity, unit, unitPrice, total }]. Apagar a compra apaga a nota; a chave
-- de acesso (44 dígitos) é única por conta, então a mesma nota não entra duas vezes.
create table public.house_receipts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  purchase_id uuid not null references public.house_purchases (id) on delete cascade,
  access_key text not null check (access_key ~ '^[0-9]{44}$'),
  store_name text not null check (char_length(store_name) between 1 and 80),
  store_cnpj text not null default '' check (char_length(store_cnpj) <= 18),
  day date not null,
  total numeric(12, 2) not null check (total > 0),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, access_key)
);

create index house_receipts_user_id_day_idx on public.house_receipts (user_id, day);
create index house_receipts_purchase_id_idx on public.house_receipts (purchase_id);

create trigger set_updated_at before update on public.house_receipts
  for each row execute function public.set_updated_at();

alter table public.house_receipts enable row level security;

revoke all on public.house_receipts from anon, authenticated;
grant select, insert, update, delete on public.house_receipts to authenticated;

create policy "own rows" on public.house_receipts for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
