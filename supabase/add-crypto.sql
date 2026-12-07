-- Rumo: acrescenta a categoria "criptoativos" (BTC etc.) aos ativos de um banco que já existe.
-- Cole no SQL Editor e execute uma vez, ANTES de abrir a versão nova do app. Pode rodar de novo sem problema.
-- Num projeto novo, não precisa: o `schema.sql` já traz a categoria.

begin;

alter table public.assets drop constraint if exists assets_asset_class_check;

alter table public.assets
  add constraint assets_asset_class_check
  check (asset_class in ('stock', 'fii', 'etf', 'treasury', 'crypto'));

commit;
