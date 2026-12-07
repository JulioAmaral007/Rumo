---
paths:
  - "actions/**"
  - "services/**"
  - "repositories/**"
  - "schemas/**"
  - "types/**"
  - "lib/**"
  - "app/**/use-*.ts"
---

# Camada de dados (store em memória + escrita otimista)

## Leitura

- Tudo é carregado **uma vez** em `dataStore` (`repositories/data-store.ts`), em páginas de 1000 linhas (`fetchAllRows`: a API corta sem avisar). Recarrega quando a aba volta a ficar visível.
- Componentes leem com `useSyncExternalStore` (`use-stored-data.ts`). Os services leem **de forma síncrona**: não faça `await` para ler dado.
- Linha inválida **lança erro** em vez de virar vazio (`rows.ts` valida com zod). A tela mostra o cartão de erro com "Tentar de novo". Nunca "conserte" dado ruim trocando por padrão.
- Nada é escrito antes de os dados carregarem.
- `select("*")` é aceito em `database.ts` porque `rows.ts` mapeia a linha inteira. Em tabela com coluna pesada, liste as colunas.

## Escrita

- Sempre `dataStore.write(change, persist)`. O `change` é **puro** (é reaplicado sobre a cópia confirmada). O `persist` entra numa fila e roda em ordem.
- Se `persist` falha, a tela volta ao que o banco confirmou. O componente pode ter desmontado antes da resposta, então erro de escrita avisa por **toast**.
- Operação em várias tabelas que precisa ser atômica vira função SQL chamada por `rpc` (como `replace_data`). Nunca vários requests soltos.

## Actions

- Função async comum em `actions/<entidade>.actions.ts`. Ordem: `schema.safeParse(input)` → falhou: `{ error: issues[0]?.message ?? "Dados inválidos" }` → `try` chamando o service → sucesso `{}`.
- Nunca lança para a UI. Devolve `{ error }` com mensagem em pt-BR vinda de constante (`SAVE_ERROR`).
- O `catch` das actions hoje descarta a causa. Ao mexer numa action, registre-a com `console.error("[action:nome]", error)` antes de devolver a mensagem genérica. Não devolva `error.message` ao usuário.
- Sem `"use server"`.

## Services

- Regra de negócio e view models derivados. **Puros** sempre que possível (entram os dados, saem os números), porque isso os deixa testáveis.
- Regra de dinheiro, parcelas, ciclo de pagamento ou rendimento tem teste ao lado (`*.service.test.ts`).
- Cálculo caro roda uma vez, no `useMemo` da view (`dashboard.tsx`), não dentro dos cards.

## Schemas e tipos

- Zod primeiro. Schema do **formulário** (strings mascaradas) é separado do schema **numérico**/armazenado.
- Importe `z` de `"zod"` direto (aqui não há wrapper).
- Tipos de entrada vêm do schema (`NewExpenseInput = z.infer<...>`). Tipos de domínio ficam em `types/<entidade>.ts`.
- Dado de API externa (brapi) tem schema **tolerante** (qualquer campo pode ser `null`), ao contrário das linhas do banco.

## Dinheiro, meses e datas

- Mês é string `"YYYY-MM"`. Conta de mês só em `lib/month.ts`, nunca com `Date` e fuso.
- Dinheiro é `number` em reais: arredonde com `round2`, formate com `formatCurrencyBRL`, leia máscara com `parseCurrencyInput`.
- Horas guardadas em **minutos inteiros** (`lib/hours.ts`).

## Servidor (exceção)

Só existem `proxy.ts`, `app/api/**`, `app/auth/**` e `lib/brapi/` (`import "server-only"`). Qualquer coisa nova que precise de segredo ou cota externa vai por route handler que confere a sessão (ver `security.md`). Chamadas à brapi só por `brapiGet`.
