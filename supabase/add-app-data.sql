-- Rumo: todos os dados da conta numa requisição só.
-- Cole no SQL Editor e execute; pode rodar de novo. Rode também em projetos novos, depois do `schema.sql` e dos
-- `add-*.sql` (precisa de todas as tabelas e da função do `add-house-link.sql`). Não guarda nada: só lê.
--
-- Sem esta função o app continua funcionando, mas abre com 14 requisições (uma por tabela, cada uma com a sua
-- contagem de linhas) em vez de uma. As colunas e a ordem de cada lista são as de `repositories/database.ts`
-- (`TABLE_QUERIES`): mudando uma, mude a outra.

begin;

create or replace function public.get_app_data()
returns jsonb
language sql
stable
security invoker -- vale a row level security de quem chama: só as linhas da própria conta
set search_path = ''
as $$
  select jsonb_build_object(
    'expenses', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, kind, name, start_month, end_month, paid_months, amount, installments, amounts, overrides,
          created_at, updated_at, deleted_at
        from public.expenses
      ) t
    ),
    'work_days', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]'::jsonb)
      from (select day, amount, morning_minutes, afternoon_minutes from public.work_days) t
    ),
    'investments', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (select id, name, balances, created_at from public.investments) t
    ),
    'assets', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, asset_class, ticker, international_kind, operations, manual_price, manual_dividends, created_at
        from public.assets
      ) t
    ),
    'workout_logs', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.exercise), '[]'::jsonb)
      from (select exercise, day, kg, reps, sets, note from public.workout_logs) t
    ),
    'body_measures', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]'::jsonb)
      from (select day, measures from public.body_measures) t
    ),
    'buy_suggestions', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.month), '[]'::jsonb)
      from (select month, researched_at, items from public.buy_suggestions) t
    ),
    'price_history', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day), '[]'::jsonb)
      from (select day, prices from public.price_history) t
    ),
    'user_settings', (
      select to_jsonb(t)
      from (
        select hourly_rate, hours_per_day, cdi_rate, cdi_percent, pay_cycle, workout_plan from public.user_settings
      ) t
    ),
    'house_bills', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, flow, name, parent_id, is_variable, start_month, end_month, amounts, overrides, created_at
        from public.house_bills
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_purchases', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, day, category, amount, note, installments, checked_months, created_at
        from public.house_purchases
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_receipts', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, purchase_id, access_key, store_name, store_cnpj, day, total, items, created_at
        from public.house_receipts
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_boxes', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, name, opening_balance, target, covers_bill_id, entries, created_at
        from public.house_boxes
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'house_settings', (
      select to_jsonb(t)
      from (
        select person_a, person_b, goal_market, goal_meat, goal_fuel, weekly_limit, paid
        from public.house_settings
        where user_id = (select auth.uid()) -- a casa ligada vem à parte
      ) t
    ),
    'linked_house', public.get_linked_house()
  )
$$;

revoke execute on function public.get_app_data() from public, anon;
grant execute on function public.get_app_data() to authenticated;

commit;
