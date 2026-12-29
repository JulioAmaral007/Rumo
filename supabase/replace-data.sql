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
  price_days jsonb := backup -> 'priceHistory';
  house jsonb := backup -> 'house';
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

  -- Um backup sem o ciclo do salário mantém o configurado.
  if jsonb_typeof(income -> 'payCycle') = 'object' then
    update public.user_settings set pay_cycle = income -> 'payCycle' where user_id = owner;
  end if;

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

  -- E os treinos: sem eles no arquivo, ficam os atuais. A semana e as fichas, sem a chave `plan`, também.
  if jsonb_typeof(workout) = 'object' then
    if workout ? 'plan' then
      update public.user_settings set workout_plan = nullif(workout -> 'plan', 'null'::jsonb) where user_id = owner;
    end if;

    delete from public.workout_logs where user_id = owner;
    delete from public.body_measures where user_id = owner;

    insert into public.workout_logs (user_id, exercise, day, kg, reps, sets, note)
    select owner, row.exercise, row.day, (top.value ->> 'kg')::numeric, (top.value ->> 'reps')::smallint, row.sets, row.note
    from (
      select
        exercise.key as exercise,
        entry.key::date as day,
        -- Um registro de antes das séries (só carga e repetições) vale como uma série.
        nullif(
          coalesce(entry.value -> 'sets', jsonb_build_array(entry.value - 'note')),
          '[]'::jsonb
        ) as sets,
        entry.value ->> 'note' as note
      from jsonb_each(coalesce(workout -> 'logs', '{}'::jsonb)) as exercise,
        jsonb_each(exercise.value) as entry
    ) as row
    left join lateral (
      select item as value
      from jsonb_array_elements(row.sets) as item
      order by (item ->> 'kg')::numeric desc nulls last, (item ->> 'reps')::integer desc nulls last
      limit 1
    ) as top on true;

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

  -- E o histórico de preços (`add-price-history.sql`): sem ele no arquivo, fica o atual.
  if jsonb_typeof(price_days) = 'object' then
    delete from public.price_history where user_id = owner;

    insert into public.price_history (user_id, day, prices)
    select owner, entry.key::date, entry.value
    from jsonb_each(price_days) as entry;
  end if;

  -- E a casa (`add-house.sql`): sem ela no arquivo, fica a atual.
  if jsonb_typeof(house) = 'object' then
    delete from public.house_receipts where user_id = owner;
    delete from public.house_settings where user_id = owner;
    delete from public.house_bills where user_id = owner;
    delete from public.house_purchases where user_id = owner;
    delete from public.house_boxes where user_id = owner;

    insert into public.house_settings (
      user_id, person_a, person_b, goal_market, goal_meat, goal_fuel, weekly_limit, paid
    )
    select
      owner,
      settings -> 'people' ->> 0,
      settings -> 'people' ->> 1,
      (settings -> 'goals' ->> 'market')::numeric,
      (settings -> 'goals' ->> 'meat')::numeric,
      (settings -> 'goals' ->> 'fuel')::numeric,
      (settings ->> 'weeklyLimit')::numeric,
      settings -> 'paid'
    from (select house -> 'settings' as settings) as source;

    insert into public.house_bills (
      id, user_id, flow, name, parent_id, is_variable, start_month, end_month, amounts, overrides, created_at
    )
    select
      (item ->> 'id')::uuid,
      owner,
      item ->> 'flow',
      item ->> 'name',
      (item ->> 'parentId')::uuid,
      (item ->> 'isVariable')::boolean,
      (item ->> 'startMonth')::public.month_key,
      (item ->> 'endMonth')::public.month_key,
      item -> 'amounts',
      item -> 'overrides',
      (item ->> 'createdAt')::timestamptz
    from jsonb_array_elements(house -> 'bills') as item;

    insert into public.house_purchases (
      id, user_id, day, category, amount, note, installments, checked_months, created_at
    )
    select
      (item ->> 'id')::uuid,
      owner,
      (item ->> 'date')::date,
      item ->> 'category',
      (item ->> 'amount')::numeric,
      item ->> 'note',
      (item ->> 'installments')::smallint,
      array(select jsonb_array_elements_text(item -> 'checkedMonths'))::public.month_key[],
      (item ->> 'createdAt')::timestamptz
    from jsonb_array_elements(house -> 'purchases') as item;

    -- As notas (`add-house-receipts.sql`) vêm depois das compras, a que cada uma pertence.
    insert into public.house_receipts (
      id, user_id, purchase_id, access_key, store_name, store_cnpj, day, total, items, created_at
    )
    select
      (item ->> 'id')::uuid,
      owner,
      (item ->> 'purchaseId')::uuid,
      item ->> 'accessKey',
      item ->> 'storeName',
      item ->> 'storeCnpj',
      (item ->> 'date')::date,
      (item ->> 'total')::numeric,
      item -> 'items',
      (item ->> 'createdAt')::timestamptz
    from jsonb_array_elements(coalesce(house -> 'receipts', '[]'::jsonb)) as item;

    insert into public.house_boxes (id, user_id, name, opening_balance, target, covers_bill_id, entries, created_at)
    select
      (item ->> 'id')::uuid,
      owner,
      item ->> 'name',
      (item ->> 'openingBalance')::numeric,
      (item ->> 'target')::numeric,
      (item ->> 'coversBillId')::uuid,
      item -> 'entries',
      (item ->> 'createdAt')::timestamptz
    from jsonb_array_elements(house -> 'boxes') as item;
  end if;
end
$$;

revoke execute on function public.replace_data(jsonb) from public, anon;
grant execute on function public.replace_data(jsonb) to authenticated;

commit;
