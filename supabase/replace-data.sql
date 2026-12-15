-- Rumo: troca os dados da conta pelos de um backup (versão 3), numa única transação: ou troca tudo, ou nada.
-- É o que o botão "Importar" do app chama. Rode no SQL Editor depois do `schema.sql`; pode rodar de novo.

begin;

create or replace function public.replace_data(backup jsonb)
returns void
language plpgsql
security invoker -- vale a row level security de quem chama
set search_path = ''
as $$
declare
  owner uuid := auth.uid();
  income jsonb := backup -> 'income';
  investments jsonb := backup -> 'investments';
  assets jsonb := backup -> 'assets';
  workout jsonb := backup -> 'workout';
  picks jsonb := backup -> 'suggestions';
begin
  if owner is null then
    raise exception 'É preciso estar logado.';
  end if;
  if backup ->> 'app' is distinct from 'rumo' or backup ->> 'version' is distinct from '3'
    or jsonb_typeof(backup -> 'expenses') is distinct from 'array'
    or jsonb_typeof(income) is distinct from 'object' then
    raise exception 'Não é um backup desta versão do Rumo.';
  end if;

  delete from public.expenses where user_id = owner;

  insert into public.expenses (
    id, user_id, kind, name, start_month, end_month, paid_months, amount, installments, amounts, overrides,
    created_at, updated_at, deleted_at
  )
  select
    (item ->> 'id')::uuid,
    owner,
    item ->> 'kind',
    item ->> 'name',
    (item ->> 'startMonth')::public.month_key,
    (item ->> 'endMonth')::public.month_key,
    array(select jsonb_array_elements_text(item -> 'paidMonths'))::public.month_key[],
    (item ->> 'amount')::numeric,
    (item ->> 'installments')::smallint,
    item -> 'amounts',
    item -> 'overrides',
    (item ->> 'createdAt')::timestamptz,
    (item ->> 'updatedAt')::timestamptz,
    (item ->> 'deletedAt')::timestamptz
  from jsonb_array_elements(backup -> 'expenses') as item;

  delete from public.work_days where user_id = owner;

  insert into public.work_days (user_id, day, amount, morning_minutes, afternoon_minutes)
  select
    owner,
    entry.key::date,
    entry.value::numeric,
    (income -> 'hours' -> entry.key ->> 'morning')::integer,
    (income -> 'hours' -> entry.key ->> 'afternoon')::integer
  from jsonb_each_text(coalesce(income -> 'daily', '{}'::jsonb)) as entry;

  insert into public.user_settings (user_id, hourly_rate, hours_per_day)
  values (
    owner,
    coalesce((income ->> 'hourlyRate')::numeric, 24),
    coalesce((income ->> 'hoursPerDay')::numeric, 8)
  )
  on conflict (user_id) do update
    set hourly_rate = excluded.hourly_rate, hours_per_day = excluded.hours_per_day;

  -- Backups sem valores guardados mantêm os atuais.
  if jsonb_typeof(investments) = 'object' then
    update public.user_settings
    set cdi_rate = coalesce((investments ->> 'cdiRate')::numeric, cdi_rate),
        cdi_percent = coalesce((investments ->> 'cdiPercent')::numeric, cdi_percent)
    where user_id = owner;

    delete from public.investments where user_id = owner;

    insert into public.investments (id, user_id, name, balances)
    select (item ->> 'id')::uuid, owner, item ->> 'name', item -> 'balances'
    from jsonb_array_elements(coalesce(investments -> 'items', '[]'::jsonb)) as item;
  end if;

  -- Do mesmo jeito, um backup sem ativos mantém os atuais.
  if jsonb_typeof(assets) = 'array' then
    delete from public.assets where user_id = owner;

    insert into public.assets (id, user_id, asset_class, ticker, international_kind, operations, manual_price, manual_dividends)
    select
      (item ->> 'id')::uuid,
      owner,
      item ->> 'assetClass',
      item ->> 'ticker',
      -- Backup de antes do tipo não traz a chave: fica nulo.
      item ->> 'internationalKind',
      item -> 'operations',
      -- `null` do JSON vira nulo do banco.
      nullif(item -> 'manualPrice', 'null'::jsonb),
      coalesce(item -> 'manualDividends', '{}'::jsonb)
    from jsonb_array_elements(assets) as item;
  end if;

  -- E os treinos: sem eles no arquivo, ficam os atuais.
  if jsonb_typeof(workout) = 'object' then
    delete from public.workout_logs where user_id = owner;
    delete from public.body_measures where user_id = owner;

    insert into public.workout_logs (user_id, exercise, day, kg, reps)
    select
      owner,
      exercise.key,
      entry.key::date,
      (entry.value ->> 'kg')::numeric,
      (entry.value ->> 'reps')::smallint
    from jsonb_each(coalesce(workout -> 'logs', '{}'::jsonb)) as exercise,
      jsonb_each(exercise.value) as entry;

    insert into public.body_measures (user_id, day, measures)
    select owner, item.key::date, item.value
    from jsonb_each(coalesce(workout -> 'measures', '{}'::jsonb)) as item;
  end if;

  -- E as sugestões de compra: sem elas no arquivo, ficam as atuais.
  if jsonb_typeof(picks) = 'object' then
    delete from public.buy_suggestions where user_id = owner;

    insert into public.buy_suggestions (user_id, month, researched_at, items)
    select
      owner,
      entry.key::public.month_key,
      (entry.value ->> 'researchedAt')::date,
      coalesce(entry.value -> 'items', '[]'::jsonb)
    from jsonb_each(picks) as entry;
  end if;
end
$$;

revoke execute on function public.replace_data(jsonb) from public, anon;
grant execute on function public.replace_data(jsonb) to authenticated;

commit;
