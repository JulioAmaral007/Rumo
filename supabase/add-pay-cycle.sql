-- Rumo: datas do ciclo do salário (Configurações → Ciclo do salário).
-- Para um banco que já existe: cole no SQL Editor e execute antes de abrir a versão nova; pode rodar de novo.
-- Depois rode de novo o `replace-data.sql` e o `add-app-data.sql`.

begin;

alter table public.user_settings
  add column if not exists pay_cycle jsonb not null default '{}'::jsonb check (jsonb_typeof(pay_cycle) = 'object');

commit;
