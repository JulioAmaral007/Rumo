-- Rumo: liga uma conta pessoal à conta da casa. A parte dela entra sozinha nos gastos do painel e ela abre a página
-- Casa (ver e lançar) pelo menu da conta, sem sair. Cole no SQL Editor e execute; pode rodar de novo.
-- Num banco que já tem o app: rode ANTES o `add-app-data.sql` novo. Sem ele, o acesso liberado aqui misturaria as
-- linhas da casa nos dados da conta pessoal. Num banco novo, rode este antes daquele, que chama `get_linked_house`.
-- Sozinho não liga conta nenhuma: o vínculo é o comando do fim, com os e-mails trocados.

begin;

-- Quem pode abrir a casa de outra conta. `person`: a posição de quem lê em "Quem divide as contas" (0 = primeira pessoa,
-- 1 = segunda). `start_month`: o primeiro mês em que a parte da casa entra nos gastos dela.
create table if not exists public.house_links (
  viewer_id uuid primary key references auth.users (id) on delete cascade,
  house_id uuid not null references auth.users (id) on delete cascade,
  person smallint not null check (person in (0, 1)),
  start_month public.month_key not null,
  created_at timestamptz not null default now(),
  constraint house_links_other_account check (viewer_id <> house_id)
);

create index if not exists house_links_house_id_idx on public.house_links (house_id);

-- Sem policy e sem grant, de propósito: pela API ninguém lê nem cria vínculo (criar um daria acesso à casa de outra
-- conta). Só se mexe nesta tabela pelo SQL Editor.
alter table public.house_links enable row level security;
revoke all on public.house_links from anon, authenticated;

-- A casa ligada à conta de quem chama, ou null: vem à parte das linhas da própria conta.
create or replace function public.get_linked_house()
returns jsonb
language sql
stable
security definer -- lê linhas de outra conta: por isso tudo aqui passa pelo vínculo de `auth.uid()`
set search_path = ''
as $$
  select jsonb_build_object(
    'house_id', link.house_id,
    'person', link.person,
    'start_month', link.start_month,
    'house_bills', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, flow, name, parent_id, is_variable, start_month, end_month, amounts, overrides, created_at
        from public.house_bills
        where user_id = link.house_id
      ) t
    ),
    'house_purchases', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, day, category, amount, note, installments, checked_months, created_at
        from public.house_purchases
        where user_id = link.house_id
      ) t
    ),
    'house_receipts', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.day, t.id), '[]'::jsonb)
      from (
        select id, purchase_id, access_key, store_name, store_cnpj, day, total, items, created_at
        from public.house_receipts
        where user_id = link.house_id
      ) t
    ),
    'house_boxes', (
      select coalesce(jsonb_agg(to_jsonb(t) order by t.created_at, t.id), '[]'::jsonb)
      from (
        select id, name, opening_balance, target, covers_bill_id, entries, created_at
        from public.house_boxes
        where user_id = link.house_id
      ) t
    ),
    'house_settings', (
      select to_jsonb(t)
      from (
        select person_a, person_b, goal_market, goal_meat, goal_fuel, weekly_limit, paid
        from public.house_settings
        where user_id = link.house_id
      ) t
    )
  )
  from public.house_links as link
  where link.viewer_id = (select auth.uid())
$$;

revoke execute on function public.get_linked_house() from public, anon;
grant execute on function public.get_linked_house() to authenticated;

-- O id da casa ligada à conta de quem chama, ou null. As policies e o proxy usam: a tabela do vínculo não tem grant.
create or replace function public.linked_house_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select house_id from public.house_links where viewer_id = (select auth.uid())
$$;

revoke execute on function public.linked_house_id() from public, anon;
grant execute on function public.linked_house_id() to authenticated;

-- A conta ligada abre a página Casa: lê e escreve nas linhas da conta da casa, além das próprias ("own rows").
drop policy if exists "linked account" on public.house_settings;
create policy "linked account" on public.house_settings for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_bills;
create policy "linked account" on public.house_bills for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_purchases;
create policy "linked account" on public.house_purchases for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_receipts;
create policy "linked account" on public.house_receipts for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

drop policy if exists "linked account" on public.house_boxes;
create policy "linked account" on public.house_boxes for all to authenticated
  using (user_id = (select public.linked_house_id()))
  with check (user_id = (select public.linked_house_id()));

commit;

-- O vínculo. Troque os e-mails e execute (sem os `--`); precisa devolver uma linha. Nenhuma linha = e-mail errado.
-- Não guarde os e-mails verdadeiros neste arquivo: ele vai para o repositório.
--
-- insert into public.house_links (viewer_id, house_id, person, start_month)
-- select viewer.id, house.id, 1, '2026-12'
-- from auth.users as viewer, auth.users as house
-- where viewer.email = 'pessoal@exemplo.com' and house.email = 'casa@exemplo.com'
-- on conflict (viewer_id) do update
--   set house_id = excluded.house_id, person = excluded.person, start_month = excluded.start_month
-- returning person, start_month;
--
-- Para desligar: delete from public.house_links;
