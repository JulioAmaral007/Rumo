-- Rumo: na casa, "Já pagou" e o dinheiro guardado numa caixinha gravam só o que mudou.
-- Cole no SQL Editor e execute; pode rodar de novo. Não muda nenhum dado nem o backup. Num projeto novo o `schema.sql` já
-- cria as duas funções.
--
-- Antes o app regravava a lista inteira: com a página aberta em dois celulares, o segundo a gravar apagava o que o
-- primeiro tinha lançado. Aqui o `update` trava a linha e soma sobre o que há nela naquele instante. Até este arquivo
-- rodar, o app funciona como antes, com esse risco.

begin;

-- Marca (ou desmarca) que a pessoa pagou a parte do mês. Recebe o estado final, e não "inverter": repetir não desfaz.
-- `house_id` nulo é a casa da própria conta. Devolve `false` quando a casa ainda não tem a linha de ajustes.
create or replace function public.set_house_paid(
  house_id uuid, paid_month public.month_key, person integer, is_paid boolean
)
returns boolean
language sql
security invoker -- vale a row level security de quem chama: a própria casa ou a ligada
set search_path = ''
as $$
  with saved as (
    update public.house_settings as s
    set paid = jsonb_set(s.paid, array[paid_month::text], (
      select coalesce(jsonb_agg(payer.position order by payer.position), '[]'::jsonb)
      from (
        select entry.value::integer as position
        from jsonb_array_elements_text(coalesce(s.paid -> paid_month::text, '[]'::jsonb)) as entry
        where entry.value::integer <> person
        union
        select person where is_paid
      ) as payer
    ))
    where s.user_id = coalesce(house_id, (select auth.uid())) and person in (0, 1)
    returning 1
  )
  select exists (select 1 from saved)
$$;

-- Acrescenta um depósito (ou, negativo, uma retirada) à caixinha. Devolve `false` se ela não existe mais.
create or replace function public.add_house_box_entry(
  box_id uuid, entry_id uuid, entry_month public.month_key, entry_date date, entry_amount numeric
)
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with saved as (
    update public.house_boxes as box
    set entries = box.entries || jsonb_build_array(
      jsonb_build_object('id', entry_id, 'month', entry_month, 'date', entry_date, 'amount', entry_amount)
    )
    where box.id = box_id
    returning 1
  )
  select exists (select 1 from saved)
$$;

revoke execute on function public.set_house_paid(uuid, public.month_key, integer, boolean) from public, anon;
grant execute on function public.set_house_paid(uuid, public.month_key, integer, boolean) to authenticated;
revoke execute on function public.add_house_box_entry(uuid, uuid, public.month_key, date, numeric) from public, anon;
grant execute on function public.add_house_box_entry(uuid, uuid, public.month_key, date, numeric) to authenticated;

commit;
