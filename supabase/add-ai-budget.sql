-- Rumo: limite diário de análises com IA (OpenAI), para os créditos não sumirem num clique repetido.
-- Cole no SQL Editor e execute; pode rodar de novo. Sem isto, o app não chama a OpenAI (não teria como contar).
-- Rode também em projetos novos, depois do `schema.sql`. Nada daqui entra no backup.

begin;

-- Quantas análises saíram em cada dia (de Brasília).
create table if not exists public.ai_usage (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  requests integer not null check (requests >= 0),
  primary key (user_id, day)
);

-- Reserva uma análise do dia: soma e confere o teto numa operação só, e dois cliques ao mesmo tempo não passam dele.
-- Devolve quantas saíram hoje, ou nulo quando as de hoje acabaram.
create or replace function public.consume_ai_request(daily_limit integer)
returns integer
language sql
security invoker -- vale a row level security de quem chama
set search_path = ''
as $$
  insert into public.ai_usage as counter (user_id, day, requests)
  select auth.uid(), (now() at time zone 'America/Sao_Paulo')::date, 1
  where daily_limit > 0
  on conflict (user_id, day) do update
    set requests = counter.requests + 1
    where counter.requests < daily_limit
  returning requests
$$;

alter table public.ai_usage enable row level security;

revoke all on public.ai_usage from anon, authenticated;
grant select, insert, update, delete on public.ai_usage to authenticated;

drop policy if exists "own rows" on public.ai_usage;
create policy "own rows" on public.ai_usage for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke execute on function public.consume_ai_request(integer) from public, anon;
grant execute on function public.consume_ai_request(integer) to authenticated;

commit;
