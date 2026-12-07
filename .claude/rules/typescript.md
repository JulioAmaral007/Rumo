---
paths:
  - "**/*.ts"
  - "**/*.tsx"
---

# TypeScript

O lint já barra `any`, `enum`, `x!`, `React.FC` e import de tipo sem `import type`. Não escreva isso. Se o lint reclamar, corrija o código, não a regra.

- `strict: true`. Trate `null` e `undefined`.
- `unknown` em `catch (error: unknown)` e em dado externo. Valide antes de acessar propriedades.
- Constantes compartilhadas: objeto `as const` + `type X = (typeof OBJ)[keyof typeof OBJ]`. Prefira union a `string` solto.
- Funções exportadas têm retorno explícito (`Promise<void>`, `Promise<ExpenseActionState>`). Em função local, deixe inferir.
- Props em `interface XProps`; componente é função nomeada (`export function X(props: XProps)`).
- Tipo de entrada vem do schema (`z.infer`). Não repita à mão.
- `Pick`, `Omit`, `Partial`, `Record` em vez de recriar utilitário.
- Não há tipos gerados do Supabase. O tipo da linha é uma `interface XRow` em `repositories/rows.ts`, e a linha é **validada com zod** ao entrar. Cast (`as`) só nessa borda (`fetchAllRows`). Em outro lugar, estreite o tipo ou valide.
