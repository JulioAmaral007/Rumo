-- Rumo: o treino passa a guardar série por série, uma anotação por exercício e a sua semana com as fichas.
-- Para um banco que já existe: cole no SQL Editor e execute ANTES de abrir a versão nova do app (sem as colunas, os
-- dados não carregam); pode rodar de novo. Depois rode de novo o `replace-data.sql` e o `add-app-data.sql`.
-- O histórico de cargas continua: cada registro antigo vale como uma série. Num projeto novo, o `schema.sql` já traz.

begin;

alter table public.workout_logs
  add column if not exists sets jsonb check (jsonb_typeof(sets) = 'array'),
  add column if not exists note text check (char_length(note) <= 200);

-- Uma anotação sem série também é um registro.
alter table public.workout_logs drop constraint if exists workout_logs_not_empty;
alter table public.workout_logs
  add constraint workout_logs_not_empty check (kg is not null or reps is not null or note is not null);

alter table public.user_settings
  add column if not exists workout_plan jsonb check (jsonb_typeof(workout_plan) = 'object');

commit;
