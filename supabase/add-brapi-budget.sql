-- Rumo: limite diário de requisições à brapi e o cache das respostas.
-- Cole no SQL Editor e execute; pode rodar de novo. Sem isto, o app não chama a brapi (não teria como contar).
-- Rode também em projetos novos, depois do `schema.sql`. Nada daqui entra no backup.

begin;

-- Quantas requisições saíram em cada dia (de Brasília).
create table if not exists public.brapi_usage (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  requests integer not null check (requests >= 0),
  primary key (user_id, day)
);

-- A última resposta de cada URL: as boas e as recusas (400, 403, 404), para não pagar por elas de novo.
create table if not exists public.brapi_cache (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  url text not null,
  status smallint not null,
  code text,
  body jsonb,
  fetched_at timestamptz not null default now(),
  primary key (user_id, url)
);

-- Reserva uma requisição do dia: soma e confere o teto numa operação só, e duas chamadas ao mesmo tempo não
-- passam dele. Devolve quantas saíram hoje, ou nulo quando as de hoje acabaram.
create or replace function public.consume_brapi_request(daily_limit integer)
returns integer
language sql
security invoker -- vale a row level security de quem chama
set search_path = ''
as $$
  insert into public.brapi_usage as counter (user_id, day, requests)
  select auth.uid(), (now() at time zone 'America/Sao_Paulo')::date, 1
  where daily_limit > 0
  on conflict (user_id, day) do update
    set requests = counter.requests + 1
    where counter.requests < daily_limit
  returning requests
$$;

alter table public.brapi_usage enable row level security;
alter table public.brapi_cache enable row level security;

revoke all on public.brapi_usage, public.brapi_cache from anon, authenticated;
grant select, insert, update, delete on public.brapi_usage, public.brapi_cache to authenticated;

drop policy if exists "own rows" on public.brapi_usage;
create policy "own rows" on public.brapi_usage for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "own rows" on public.brapi_cache;
create policy "own rows" on public.brapi_cache for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke execute on function public.consume_brapi_request(integer) from public, anon;
grant execute on function public.consume_brapi_request(integer) to authenticated;

commit;
