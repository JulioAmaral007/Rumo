-- Rumo: acrescenta o tipo do ativo internacional (ação, ETF ou BDR) aos ativos de um banco que já existe.
-- Cole no SQL Editor e execute uma vez, ANTES de abrir a versão nova do app, e depois rode `replace-data.sql` de novo
-- (a função `replace_data` passa a gravar a coluna). Pode rodar de novo sem problema.
-- Num projeto novo, não precisa: o `schema.sql` já traz a coluna.

begin;

alter table public.assets add column if not exists international_kind text;

alter table public.assets drop constraint if exists assets_international_kind_check;

alter table public.assets
  add constraint assets_international_kind_check
  check (international_kind in ('stock', 'etf', 'bdr'));

commit;
