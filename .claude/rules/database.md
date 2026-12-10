---
paths:
  - "supabase/**"
  - "repositories/**"
  - "schemas/backup.schema.ts"
---

# Banco de dados (Supabase / Postgres)

Os scripts de `supabase/` são **rodados à mão** no SQL Editor. Não há CLI de migrations.

## Mudar o banco

- Estrutura nova: atualize `supabase/schema.sql` (banco novo) **e** crie um `supabase/add-<assunto>.sql` idempotente (banco que já existe). Documente a ordem de execução no `CLAUDE.md`, na seção Commands.
- Por padrão, **escreva o arquivo e avise o dono para rodar**. O MCP do Supabase está habilitado neste projeto, mas só aplique algo no banco real se ele pedir.
- `clear-before-december.sql` destrói dados. Nunca rode sem backup e sem pedido explícito.
- Arquivo de backup e SQL gerado a partir dele têm **dado real**: nunca entram em commit.

## Checklist: dado novo guardado

Mudou o formato de algo guardado? Passe por todos, na ordem:

1. `types/<entidade>.ts` e `schemas/<entidade>.schema.ts`.
2. `repositories/rows.ts` (tipo da linha, `from…`/`to…`) e `repositories/database.ts`.
3. O repository e o service.
4. `schemas/backup.schema.ts` **e** a função `replace_data` (`supabase/replace-data.sql`). Tudo que é guardado entra no backup, e a importação troca tudo numa única transação.
5. `schema.sql` + `add-*.sql`.
6. Teste do service, se houver regra.
7. `CLAUDE.md` (Domain model).

Fora do backup, de propósito: `brapi_cache`, `brapi_usage`, `ai_usage`.

## Tabela nova

- `user_id uuid not null default auth.uid() references auth.users (id) on delete cascade`. **O banco preenche** o `user_id`; o cliente nunca o envia.
- `created_at` e `updated_at` (`timestamptz`, UTC). Regras no banco: `check`, `not null`, `unique`. O app valida, mas não é a única barreira.
- Mês usa o domínio `public.month_key`. Remoção: `deleted_at` (soft delete), como em `expenses`.
- Índice em toda coluna de filtro ou ordenação, além da chave primária.

## RLS e grants

- `enable row level security` em toda tabela.
- `revoke all ... from anon, authenticated;` e depois `grant select, insert, update, delete ... to authenticated;`. Nunca para `anon`.
- Policy `"own rows"`, `for all to authenticated`, com `using` **e** `with check` iguais:
  `(select auth.uid()) = user_id`. Proibido `using (true)`.
- Função: `set search_path = ''`, nomes qualificados (`public.…`). Função que escreve em várias tabelas valida o dono dentro do SQL.
- A chave publicável é pública: o RLS é a única proteção dos dados. Tabela sem policy correta é vazamento.

## Cuidados

- Não sugira apagar o usuário para trocar a senha: o `on delete cascade` apaga todos os dados dele.
- Contas são criadas no dashboard do Supabase. Não há cadastro nem recuperação de senha na app.
