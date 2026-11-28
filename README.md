# Rumo

Planejador de gastos pessoais para quem **ganha por hora**. Você lança as horas de cada dia, cadastra os
gastos fixos, as compras parceladas e os avulsos e vê quanto custa o mês, o que os próximos já têm comprometido e se a renda
cobre tudo.

Uma página só, sem login, sem servidor e sem banco de dados: tudo fica no `localStorage` do seu navegador.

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
- O valor da hora e as horas por dia podem ser mudados ali mesmo.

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

- Previsão de 6, 12 ou 24 meses, em gráfico ou tabela, comparando gastos com a renda.
- Quando cada parcelamento acaba, quanto falta pagar e a partir de quando não há mais parcelas.
- Quanto dá para juntar com a sobra acumulada, considerando só o que está cadastrado.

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

Requer **Node.js 20.19 ou mais recente** (na linha 22, a partir da 22.13). Não há variáveis de ambiente.

```bash
git clone https://github.com/JulioAmaral007/Rumo.git
cd Rumo
npm install
npm run dev
```

Abra [http://localhost:3000](http://localhost:3000).

| Comando         | O que faz                                    |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Servidor de desenvolvimento                  |
| `npm run build` | Build de produção                            |
| `npm run start` | Roda o build de produção                     |
| `npm run lint`  | ESLint                                       |
| `npm test`      | Testes das regras de dinheiro e de mês (Vitest) |

## Seus dados

Os dados não saem do navegador. Isso também significa que **limpar os dados do site apaga tudo** e que eles não
sincronizam entre aparelhos.

Use **Baixar backup**, no rodapé, para gerar um arquivo `.json`, e **Importar** para restaurar ou levar os dados
para outro aparelho. A importação **substitui** os ganhos e todos os gastos salvos.

| Chave           | Conteúdo                                                   |
| --------------- | ---------------------------------------------------------- |
| `rumo:expenses` | Gastos fixos, parcelados e avulsos                         |
| `rumo:income`   | Valor da hora, horas por dia, horas e ganho de cada dia    |
| `rumo:theme`    | Preferência de tema (não entra no backup)                  |

Se um dado salvo estiver ilegível, o app mostra um aviso e não o troca por uma lista vazia, para que a gravação
seguinte não apague o que estava lá.

> Versões anteriores do app usavam outro formato. Os backups de versão 1 e 2 não são aceitos.

## Tecnologias

- [Next.js 16](https://nextjs.org) (App Router) e React 19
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
  → repositories/   lê e grava uma chave do localStorage, com validação
  → lib/local-storage/storage.ts   acesso ao armazenamento e aviso de mudança
```

| Pasta                       | Conteúdo                                                |
| --------------------------- | ------------------------------------------------------- |
| `app/`                      | Layout, estilos globais e a única página                |
| `app/_dashboard/`           | Cards, formulários, gráficos e hooks do painel          |
| `components/`               | Componentes de interface reutilizáveis                  |
| `lib/`                      | Utilitários de mês, tema e armazenamento                |
| `schemas/` e `types/`       | Validação e tipos                                       |
| `docs/screenshots/`         | Imagens deste README                                    |

A leitura usa `useSyncExternalStore`: qualquer gravação, nesta aba ou em outra, atualiza o painel. As convenções do
projeto, o modelo de dados e as decisões de design estão em [`CLAUDE.md`](CLAUDE.md).

## Licença

[MIT](LICENSE)
