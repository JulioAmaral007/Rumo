-- Rumo: acrescenta o treino (cargas de cada exercício e medidas do corpo) a um banco que já existe.
-- Cole no SQL Editor e execute uma vez, ANTES de abrir a versão nova do app: sem as tabelas, os dados não carregam.
-- Depois, rode de novo o `replace-data.sql`, para a importação de backup incluir os treinos.
-- Num projeto novo, não precisa: o `schema.sql` já cria as tabelas.

begin;

-- ---------------------------------------------------------------------------------------------------------------
-- Treino. workout_logs: um registro por exercício e dia (a carga e as repetições da série de trabalho; o id do
-- exercício é o do plano do app, como "pe-extensora"). body_measures: as medidas do corpo de cada dia, em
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
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, exercise, day),
  constraint workout_logs_not_empty check (kg is not null or reps is not null)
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

commit;
