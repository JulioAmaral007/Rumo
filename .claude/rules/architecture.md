# Rumo (financy) — arquitetura e forma de trabalhar

Planejador pessoal de gastos, com dados por usuário (`user_id`). Domínio, telas e design estão no `CLAUDE.md`: leia a seção da área antes de mexer nela. Estas regras cobrem a **estrutura do código**.

## A arquitetura é client-first, de propósito

Os dados vêm do Supabase uma vez, para um store em memória no navegador. As escritas são otimistas e as consultas rodam no cliente. A segurança vem do **RLS**, não de servidor. Por isso **não existe `"use server"`** e **não se adiciona**. Não troque para Server Components ou Server Actions sem o dono pedir: isso reescreve a camada de dados inteira.

## Camadas

```
componente ("use client")
  → actions/*.actions.ts          função comum: valida com zod, chama o service, devolve { error? }
  → services/*.service.ts         regra de negócio e view models derivados (puros sempre que der)
  → repositories/*.repository.ts  lê da cópia em memória; escreve via dataStore.write
      → repositories/database.ts  as consultas ao Supabase (único lugar)
      → repositories/rows.ts      linha do banco ↔ tipo do app, validada com zod
      → lib/data/store.ts         a cópia em memória e a fila de escrita
```

| Pasta | O que vai nela |
| --- | --- |
| `app/` | Rotas. `page.tsx` fino (Suspense + view). Componentes da página ficam ao lado (`app/_dashboard/`, `app/workout/`). |
| `components/ui/` | Peças genéricas, sem domínio. `layout/` = header, dock, menu. `forms/`, `feedback/`. |
| `actions/` | `<entidade>.actions.ts`. Nunca `"use server"`. |
| `services/` | `<entidade>.service.ts` e o `.test.ts` ao lado. |
| `repositories/` | `<entidade>.repository.ts`, `database.ts`, `rows.ts`, `data-store.ts`. |
| `schemas/` | `<entidade>.schema.ts` (zod). |
| `types/` | Tipos de domínio, um arquivo por entidade. |
| `lib/` | Helpers puros (`month`, `hours`, `utils`), `supabase/`, `brapi/` (só servidor), `workout/` (conteúdo fixo). |
| `supabase/` | Scripts SQL rodados à mão (ver `database.md`). |

Quem importa quem (o lint barra o que está marcado):

- Componente e página importam **actions** (escrever), **services** (derivar, de forma síncrona) e `dataStore` (hooks de leitura). ⛔ `repositories/database`, `repositories/rows`, `lib/supabase/*`.
- Action importa só **schemas, services e types**. ⛔ qualquer repository.
- Service importa repositories, schemas, types e `lib/`. ⛔ `repositories/database` e `rows` (isso é do repository). Exceção: `auth.service.ts` fala com o Supabase Auth.
- Só `repositories/database.ts` consulta as tabelas do usuário. `lib/brapi/`, `lib/bcb/`, `lib/b3/`, `lib/treasury/`, `lib/crypto/` e `app/api/**` rodam no servidor.

## Nomes

- Código, rotas e URLs em **inglês**. Texto de tela e comentários em **pt-BR**, em sentence case.
- Arquivos em `kebab-case`, com o sufixo da camada (`expense.service.ts`, `asset.schema.ts`).
- Nome explícito: `expense`, `installment`, nunca `data`, `item`, `obj`. Sem número mágico: constante nomeada (`MAX_INSTALLMENTS`).
- Comentário explica o **porquê**.

## Como trabalhar

- Antes de criar, procure o que já existe: `components/ui/*`, `lib/*`, outro service parecido. Reutilizar > estender > criar.
- Funcionalidade **removida de propósito continua removida** (ver "History" no `CLAUDE.md`). Não restaure.
- Dado novo guardado: siga o checklist de `database.md`.
- Regra nova de dinheiro, mês ou agenda entra em `services/` **com teste** (`npm test`, vitest, só `services/**/*.test.ts`).
- Mudou comportamento, tela ou regra? Atualize o `CLAUDE.md` na mesma entrega (é o hábito do histórico: `feat` seguido de `docs`).
- Arquivo novo até ~250 linhas; passando disso, extraia. Os maiores de hoje (`earnings-calendar.tsx`, `accumulated-card.tsx`) não são modelo.
- Antes de finalizar: `npm run lint` e `npm test`. Rode `npm run build` se mexeu em tipos, rotas ou config.
- Refatoração preserva comportamento e contratos.
