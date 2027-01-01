# Segurança

Os dados são pessoais e financeiros. Havendo dúvida entre praticidade e segurança, escolha segurança.

## Quem protege o quê

- **O RLS é a única proteção dos dados.** A chave publicável (`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`) é pública e as consultas rodam no navegador. Toda tabela nova precisa de RLS, policy por `user_id` e `grant` só para `authenticated` (detalhes em `database.md`).
- O `proxy.ts` só barra páginas e renova o cookie. Ele confere a sessão com `getClaims()`, que valida a assinatura. Nunca decida só lendo o cookie.
- Há cadastro (`/signup`), então **qualquer pessoa pode ter uma conta**: o RLS é o que separa os dados, e cota paga (brapi, OpenAI) conta por conta, não pelo app inteiro. Não há recuperação de senha.
- O modo da conta (`user_metadata.mode`) é editável pelo próprio usuário: serve só para escolher telas, nunca para autorizar nada.

## Route handlers (`app/api/**`, `app/auth/**`)

- Cada rota confere a sessão **ela mesma** (`getClaims`) antes de gastar cota ou ler dado. Sem sessão: `401` com mensagem genérica.
- Valide `searchParams` e corpo (`parseTickers`, schema zod) antes de usar.
- Resposta de erro nunca leva stack, erro do banco nem detalhe interno.

## Segredos

- `BRAPI_API_KEY` e `OPENAI_API_KEY` só no servidor, nunca com prefixo `NEXT_PUBLIC_`. `lib/brapi/` e `lib/openai/` têm `import "server-only"`.
- Nada de chave, token ou URL privada no código. A `service_role` do Supabase **não é usada** e não deve entrar sem o dono pedir.
- `.env.local` fica fora do git (`.env*` está no `.gitignore`, menos o `.env.example`). Variável nova entra no `.env.example` sem valor real.
- Backup, SQL gerado dele e capturas de tela não levam dado real. Os prints do README usam dado inventado.

## Entradas e saídas

- Todo dado externo passa por zod: formulário, `searchParams`, arquivo de backup importado, resposta da brapi.
- Mensagem ao usuário é genérica e em pt-BR. Nunca mostre `error.message` do Supabase. Log só com escopo, sem token, sessão ou cookie.
- `localStorage` guarda só o tema (`rumo:theme`). Nunca sessão, dado ou autorização.
- Não use `dangerouslySetInnerHTML` com conteúdo variável.
