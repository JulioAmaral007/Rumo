# Rumo

Planejador de gastos pessoais para quem **ganha por hora**. Você lança as horas de cada dia, cadastra os
gastos fixos, as compras parceladas e os avulsos e vê quanto custa o mês, o que os próximos já têm comprometido e se a renda
cobre tudo.

O acesso é por **e-mail e senha** e os dados ficam na sua conta no [Supabase](https://supabase.com) (Auth e
Postgres), iguais em qualquer aparelho.

![Painel do Rumo no computador, no tema claro](docs/screenshots/desktop-claro.png)

<sub>Todas as imagens usam dados fictícios.</sub>

## O que dá para fazer

### O mês

- O seletor no topo escolhe o mês, e todos os cards acompanham.
- Em uma frase, quanto você paga e quanto deve receber, com a sobra (ou a falta) em destaque e a diferença para o mês
  anterior.
- A **régua do mês** mostra quanto do salário vai para fixos, parcelas e avulsos e o que sobra. Logo abaixo, na mesma
  escala, o que já foi ganho, o que ainda está previsto e o plano do ciclo.
- Uma faixa de números resume o ciclo: já ganho, dias trabalhados, média por dia, plano e dias úteis sem lançamento.
- O valor da hora e as horas por dia são mudados em **Configurações** (menu da conta, no canto do cabeçalho).

### Ganhos

- Calendário para lançar as **horas de cada dia**, em dois campos (manhã e tarde); o valor do dia é calculado pelo
  valor da hora. Os campos aceitam `4`, `4:30`, `430` (4h30) ou `4,5`. Há um atalho para "Não trabalhei".
- Cada dia se preenche conforme o que rendeu. Num ciclo já fechado, um aviso conta os dias úteis sem lançamento e
  leva ao primeiro deles.
- O salário de um mês é o ciclo **do dia 26 do mês anterior ao dia 25**.
- O **salário previsto é calculado**, não digitado: dia lançado vale o que foi lançado, e cada dia útil sem
  lançamento vale `valor da hora × horas por dia` (o padrão é R$ 24 e 8 h). Fim de semana só conta quando é
  lançado. Feriados não são considerados.
- Gráfico do salário dia a dia, o ganho e o previsto, sobre as faixas dos fixos, das parcelas e dos avulsos: dá para
  ver quando os ganhos cobrem cada um e quando começa a sobrar.

### Gastos

- **Fixos:** repetem todo mês. Um reajuste pode valer deste mês em diante ou só neste mês.
- **Parcelados:** um cadastro por compra. Dá para registrar uma compra já em andamento informando qual parcela cai
  no mês.
- **Avulsos:** valem só no mês em que foram lançados; não se repetem nem têm parcelas.
- Cadastro e edição abrem num painel lateral, que no celular ocupa a tela toda.
- Marque o que já foi pago e acompanhe a barra de contas do mês. Ao quitar todas, tem confete.
- "Remover" encerra o gasto a partir do mês selecionado. "Excluir de todos os meses" fica no formulário de edição.
- **Onde pesa:** uma barra com os quatro maiores gastos do mês e o restante agrupado em "Outros".

### Futuro

- Previsão de 6 ou 12 meses, em gráfico ou tabela, comparando gastos com a renda.
- Quando cada parcelamento acaba, quanto falta pagar e a partir de quando não há mais parcelas.
- A sobra ou a falta de cada mês, considerando só o que está cadastrado.

### Investimentos

Ficam numa página própria, aberta pelo cabeçalho.

- **Ativos:** ações, fundos imobiliários, ETFs e Tesouro Direto, com cada compra e venda. O app calcula o preço médio,
  o valor de hoje e o ganho ou a perda.
- **Cotações** de ações, FIIs e ETFs pela [brapi](https://brapi.dev), com a data de referência na tela. Os
  títulos do Tesouro vêm do Tesouro Direto e as criptos, do Mercado Bitcoin ou da CoinGecko. O exterior tem o preço
  digitado.
- **Proventos:** o que cada ativo pagou, pela quantidade que você tinha na data-com. Os valores
  vêm da B3; o que faltar, dá para anotar à mão.
- **Limite diário:** as 1.000 requisições mensais do plano são divididas por 30, 33 por dia. A tela mostra
  quantas já saíram; quando acabam, ficam os últimos preços buscados.
- **Patrimônio:** o total de hoje numa régua com o pedaço de cada tipo e, na mesma escala, o que os ativos custaram
  contra o que valem.
- **Seu dinheiro trabalhando:** o rendimento e os proventos do mês convertidos em dias do seu trabalho, ao valor da
  sua hora.
- **Quanto cada ativo andou:** do preço médio ao preço de hoje, todos na mesma escala.
- **Dinheiro guardado:** anote os valores que você tem guardados e veja quanto rendem no mês escolhido, com um percentual do CDI (o padrão é
  115% de um CDI de 13,65% ao ano). O CDI vem do Banco Central e se atualiza sozinho; em **Configurações** dá para usar outra taxa.
- Previsão do rendimento da reserva nos próximos 12 meses (com e sem o imposto de renda), na faixa da reserva. A frase diz também quanto
  fica acima da inflação prevista. São estimativas: 21 dias úteis por mês, tabela regressiva do IR e sem IOF.
- **Resultado dos ativos:** quanto cada um ganhou ou perdeu, e o imposto estimado de uma venda total.
- **Evolução:** quanto se juntou mês a mês (ativos pelo que custaram e reserva estimada).
- **Exportar para IA:** um arquivo com a carteira de hoje e um prompt para uma IA analisar, ajustar e sugerir
  alternativas (em Configurações). Vão junto os limites da carteira: tetos por classe e um piso de 6 meses de
  gastos na reserva.

### Treino

Também numa página própria (`/treino` no menu, `/workout` na URL), trazida do antigo app Treino.

- **Sessão do dia:** cinco treinos por semana (complementar, perna, empurrar, puxar, perna). Cada exercício mostra as
  séries válidas, a faixa de repetições, o RIR, o aquecimento já com o peso de cada série (50% e 80% da carga de
  trabalho) e as observações. Você anota a carga e as repetições de hoje; o app mostra o que fez da última vez.
- **Progressão dupla:** quando o topo da faixa é batido, o app sugere quanto subir a carga (2,5–5% no tronco, 5–10% nas
  pernas).
- **Descanso:** um cronômetro por exercício, que vibra no celular quando acaba.
- **Cargas e medidas:** a evolução de cada exercício e do corpo (peso, cintura, quadril, peitoral, ombros, braço, coxa e
  panturrilha) em gráficos de arrastar para ler.
- **Registro** dos últimos treinos (a cópia em texto fica em **Configurações**) e o guia do sistema (série válida, aquecimento, RIR, deload).
- **Importar do app Treino** (em **Configurações**): junta o `treino-backup-….json` do app antigo ao que já está na conta.

### O mês das contas

As contas de um mês vencem no **dia 10 do mês seguinte**, a data da fatura do cartão. Por isso, até o dia 10 o
"mês atual" do app ainda é o anterior.

## No celular e no tema escuro

A interface foi pensada primeiro para o celular: uma barra de atalhos translúcida fica ao alcance do polegar, e os
gráficos são lidos arrastando o dedo, com os valores fixos acima para não ficarem cobertos.

<p>
  <img src="docs/screenshots/celular-mes.png" alt="Resumo do mês no celular" width="24%">
  <img src="docs/screenshots/celular-ganhos.png" alt="Calendário de ganhos no celular" width="24%">
  <img src="docs/screenshots/celular-gastos.png" alt="Lista de gastos no celular" width="24%">
  <img src="docs/screenshots/celular-futuro.png" alt="Previsão dos próximos meses no celular" width="24%">
</p>

O tema segue o sistema operacional, e o botão no topo alterna entre automático, claro e escuro.

![Painel do Rumo no computador, no tema escuro](docs/screenshots/desktop-escuro.png)

## Como rodar

Requer **Node.js 20.19 ou mais recente** (na linha 22, a partir da 22.13).

```bash
git clone https://github.com/JulioAmaral007/Rumo.git
cd Rumo
npm install
npm run dev
```

Antes de rodar o `npm run dev`, copie `.env.example` para `.env.local` e preencha a URL e a chave publicável do seu
projeto no [Supabase](https://supabase.com). Para as cotações, preencha também `BRAPI_API_KEY` com a chave da
[brapi](https://brapi.dev/dashboard); ela só é lida no servidor. No painel do Supabase:

1. No **SQL Editor**, rode [`supabase/schema.sql`](supabase/schema.sql) e depois
   [`supabase/replace-data.sql`](supabase/replace-data.sql). Se o banco já existia antes dos ativos, rode
   [`supabase/add-assets.sql`](supabase/add-assets.sql) e o `replace-data.sql` de novo. Para as cotações, rode também
   [`supabase/add-brapi-budget.sql`](supabase/add-brapi-budget.sql). Se o banco já existia antes do treino, rode
   [`supabase/add-workout.sql`](supabase/add-workout.sql) (antes de abrir a versão nova) e o `replace-data.sql` de novo.
2. Em **Authentication**, deixe o provedor **Email** ativado.
3. Para criar contas pela tela **Criar conta**, deixe **Allow new users to sign up** ligado e, em **URL
   Configuration**, inclua o endereço do app seguido de `/auth/confirm` nas **Redirect URLs**. Com o cadastro ligado,
   qualquer pessoa pode criar uma conta, e cada conta gasta das suas chaves da brapi e da OpenAI (o limite diário é
   por conta). Desligado, crie os usuários no painel (**Users**, com **Auto Confirm User**).
4. Quem cria a conta pela tela escolhe **Pessoal** ou **Casa** no primeiro acesso. Uma conta da casa criada antes
   disso precisa do [`supabase/set-account-mode.sql`](supabase/set-account-mode.sql).

Abra [http://localhost:3000](http://localhost:3000).

| Comando         | O que faz                                    |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Servidor de desenvolvimento                  |
| `npm run build` | Build de produção                            |
| `npm run start` | Roda o build de produção                     |
| `npm run lint`  | ESLint                                       |
| `npm test`      | Testes das regras de dinheiro e de mês (Vitest) |

## Seus dados

Os dados ficam no banco do seu projeto no Supabase, e a *row level security* limita cada conta às próprias linhas.
Só a preferência de tema fica no navegador. Sem internet, o app não carrega nem grava.

A tela muda na hora e a gravação segue em seguida; se ela falhar, um aviso aparece e a tela volta ao que está no
banco. O que for lançado em outro aparelho aparece quando a aba volta a ficar à vista.

Use **Baixar backup**, em **Configurações**, para gerar um arquivo `.json`, e **Importar backup** para restaurar. A importação
**substitui** os ganhos, todos os gastos, os valores guardados e os ativos da conta (um backup antigo, sem valores
guardados ou sem ativos, mantém os atuais). Ou tudo é trocado, ou nada.

| Tabela          | Conteúdo                                               |
| --------------- | ------------------------------------------------------ |
| `expenses`      | Gastos fixos, parcelados e avulsos                     |
| `work_days`     | Horas e ganho de cada dia lançado                      |
| `user_settings` | Valor da hora, horas por dia, CDI e percentual         |
| `investments`   | Valores guardados                                      |
| `assets`        | Ativos, com compras, vendas e proventos anotados       |

Dados que o app deixou no `localStorage` antes do banco não são apagados nem enviados: para levá-los, importe um
backup. Se o banco devolver um dado ilegível, o app mostra um aviso e não o troca por uma lista vazia.

> Versões anteriores do app usavam outro formato. Os backups de versão 1 e 2 não são aceitos.

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router) e React 19
- Supabase: Auth (e-mail e senha) e Postgres
- TypeScript
- Tailwind CSS 4
- Zod e React Hook Form
- Sonner (avisos) e Lucide (ícones)
- Vitest
- Gráficos feitos à mão com HTML, CSS e SVG, sem biblioteca de gráficos

## Arquitetura

```
Componente ("use client")
  → actions/        valida com Zod, chama o serviço e devolve { error }
  → services/       regras de negócio e dados derivados para a tela
  → repositories/   lê da cópia em memória e grava no Supabase, com validação
  → lib/data/store.ts   a cópia em memória e a fila de gravações
```

| Pasta                       | Conteúdo                                                |
| --------------------------- | ------------------------------------------------------- |
| `app/`                      | Layout, estilos globais, o painel, o login e `auth/`    |
| `app/_dashboard/`           | Cards, formulários, gráficos e hooks do painel          |
| `components/`               | Componentes de interface reutilizáveis                  |
| `lib/`                      | Utilitários de mês e tema, cópia dos dados e Supabase   |
| `supabase/`                 | O SQL do banco de dados                                 |
| `schemas/` e `types/`       | Validação e tipos                                       |
| `docs/screenshots/`         | Imagens deste README                                    |

A leitura usa `useSyncExternalStore`: qualquer gravação atualiza o painel na hora. As convenções do
projeto, o modelo de dados e as decisões de design estão em [`CLAUDE.md`](CLAUDE.md).

## Licença

[MIT](LICENSE)
