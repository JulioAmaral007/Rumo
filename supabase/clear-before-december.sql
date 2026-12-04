-- Rumo: começar do zero em dezembro/2026. Limpa o que aconteceu de novembro para trás.
-- Cole no SQL Editor do Supabase e execute uma vez. Roda numa transação: se algo falhar, nada muda.
--
-- Faça um backup antes (botão de exportar no app): isto apaga dados e não tem desfazer.
--
-- O que muda:
--   work_days   → apaga os dias até 25/11 (o salário de dezembro vai de 26/11 a 25/12, então 26–30/11 ficam).
--   expenses    → apaga os avulsos de antes de dezembro, os fixos e parcelados que já acabaram e os que foram
--                 excluídos. Os que ainda contam em dezembro ficam: o fixo passa a começar em dezembro
--                 (com o valor que valia nele) e perde reajustes e marcações de pago do passado.
--                 Parcelados em andamento ficam como estão, para a conta "parcela 3 de 10" continuar certa.
--   investments, assets e user_settings não mudam.
--
-- Para usar com outra data de corte, troque '2026-12' (mês) e '2026-11-25' (último dia de horas apagado).

begin;

-- Horas lançadas até o fim do ciclo de novembro.
delete from public.work_days
where day <= date '2026-11-25';

-- Gastos já excluídos (a exclusão lógica só existe para o "desfazer").
delete from public.expenses
where deleted_at is not null;

-- Avulsos de antes de dezembro.
delete from public.expenses
where kind = 'single'
  and start_month < '2026-12';

-- Fixos que terminaram antes de dezembro.
delete from public.expenses
where kind = 'fixed'
  and end_month is not null
  and end_month < '2026-12';

-- Parcelados cuja última parcela (ou o encerramento antes dela) caiu antes de dezembro.
delete from public.expenses
where kind = 'installment'
  and least(
        to_char((start_month::text || '-01')::date + make_interval(months => installments - 1), 'YYYY-MM'),
        coalesce(end_month::text, '9999-12')
      ) < '2026-12';

-- Fixos que seguem: começam em dezembro, com o valor que valia nele; só ficam os reajustes de dezembro em diante.
update public.expenses as e
set start_month = '2026-12',
    amounts = jsonb_build_object(
                '2026-12',
                (select entry.value from jsonb_each(e.amounts) as entry where entry.key <= '2026-12' order by entry.key desc limit 1)
              )
              || coalesce((select jsonb_object_agg(entry.key, entry.value) from jsonb_each(e.amounts) as entry where entry.key > '2026-12'), '{}'::jsonb),
    overrides = coalesce((select jsonb_object_agg(entry.key, entry.value) from jsonb_each(e.overrides) as entry where entry.key >= '2026-12'), '{}'::jsonb)
where kind = 'fixed'
  and start_month < '2026-12';

-- Os "pago" de meses que passaram.
update public.expenses
set paid_months = array(select month from unnest(paid_months) as month where month >= '2026-12')::public.month_key[]
where exists (select 1 from unnest(paid_months) as month where month < '2026-12');

commit;
