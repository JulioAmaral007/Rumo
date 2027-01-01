/**
 * O arquivo para uma IA analisar a carteira: o prompt (papel, pedido e formato de resposta) com os dados de hoje no
 * meio, em Markdown. Puro: quem chama junta cotações, proventos e limites. Nada aqui identifica a pessoa.
 */
import { ANALYST_ROLE, ANALYST_TASKS, ANSWER_FORMAT, DATA_LIMITS, INVESTOR_GOAL } from "@/lib/analysis/investment-prompt";
import { monthName, monthShortLabel } from "@/lib/month";
import { round2 } from "@/lib/utils";
import { SURPLUS_BUCKET_LABELS } from "@/services/surplus.service";
import type {
  AllocationCheck,
  Asset,
  AssetPosition,
  AssetSummary,
  ContributionSummary,
  DividendSummary,
} from "@/types/asset";
import type { PortfolioSummary } from "@/types/investment";
import type { Reserve, ReserveCheck, SurplusPlan } from "@/types/overview";
import type { AssetPerformance, TaxEstimate } from "@/types/portfolio-analysis";

type DescribeClass = (asset: Pick<Asset, "assetClass" | "internationalKind">) => string;

export interface AnalysisInput {
  /** "YYYY-MM-DD". */
  today: string;
  assets: Asset[];
  summary: AssetSummary;
  /** A reserva a CDI do mês de hoje. */
  reserve: PortfolioSummary;
  rates: { cdiRate: number; cdiPercent: number };
  limits: AllocationCheck[];
  /** Os 12 meses que terminam no mês de hoje. */
  dividends: DividendSummary;
  contributions: ContributionSummary;
  /** Quantos meses de gastos fixos a reserva e os ativos sustentam. */
  coverage: Reserve;
  /** O piso da reserva (6 meses de gastos fixos); `null` sem gastos fixos. */
  reserveCheck: ReserveCheck | null;
  performance: AssetPerformance;
  /** O imposto de uma venda de tudo hoje, estimado. */
  tax: TaxEstimate;
  /** A data da cotação mais nova, já formatada; `null` sem nenhuma. */
  quotesReference: string | null;
  describeClass: DescribeClass;
  /**
   * A divisão da sobra do mês de hoje, a mesma do card "O que fazer com a sobra": a fatia de investir é o
   * dinheiro novo para aportar. `null` quando o salário do mês não é conhecido.
   */
  surplus: SurplusPlan | null;
  /** Horizonte e tolerância a perdas, como a pessoa escreveu. Vazio deixa a linha para preencher. */
  horizon?: string;
}

/** O horizonte vira uma linha de lista: sem quebras e com tamanho limitado. */
export const MAX_HORIZON_LENGTH = 400;

function cleanHorizon(horizon: string | undefined): string {
  return (horizon ?? "").replaceAll(/\s+/g, " ").trim().slice(0, MAX_HORIZON_LENGTH);
}

// O espaço sem quebra do Intl vira espaço comum: para o modelo e para quem edita o texto, é só ruído.
const plain = (text: string) => text.replaceAll(" ", " ");
const moneyFormat = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const shareFormat = new Intl.NumberFormat("pt-BR", { style: "percent", minimumFractionDigits: 1, maximumFractionDigits: 1 });
const changeFormat = new Intl.NumberFormat("pt-BR", {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
});
const quantityFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 8 });
const numberFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

const money = (value: number) => plain(moneyFormat.format(value));
const share = (value: number) => plain(shareFormat.format(value));
const change = (value: number) => plain(changeFormat.format(value));
const date = (value: string) => value.split("-").reverse().join("/");

/** Uma célula não pode ter "|" nem quebra de linha: quebraria a tabela. */
const cell = (value: string) => value.replaceAll("|", "/").replaceAll(/\s+/g, " ").trim();

function table(header: string[], rows: string[][]): string[] {
  const line = (cells: string[]) => `| ${cells.map(cell).join(" | ")} |`;
  return [line(header), line(header.map(() => "---")), ...rows.map(line)];
}

function describePriceSource({ priceSource, asset }: AssetPosition): string {
  if (priceSource === "quote") return "Cotação";
  if (priceSource === "manual") return asset.manualPrice ? `Digitado em ${date(asset.manualPrice.date)}` : "Digitado";
  return "Sem preço atual (preço médio)";
}

function profileSection({ coverage, contributions, horizon }: AnalysisInput): string[] {
  const months = (value: number | null) => (value === null ? "sem gastos fixos informados" : `${numberFormat.format(value)} meses`);
  const typedHorizon = cleanHorizon(horizon);
  return [
    "## Sobre mim",
    "- Renda: variável, paga por hora trabalhada (sem salário fixo). Isso pede mais reserva e liquidez do que a de quem tem salário.",
    `- Gastos fixos por mês: ${money(coverage.fixedMonthly)}; com as parcelas em andamento, ${money(coverage.commitmentMonthly)}.`,
    ...(coverage.monthlyDeposit > 0
      ? [`- Guardo ${money(coverage.monthlyDeposit)} por mês na reserva de emergência, um valor fixo que não está nos gastos acima.`]
      : []),
    `- A reserva a CDI cobre ${months(coverage.savedMonths)} de gastos fixos; com os ativos pelo que custaram, ${months(coverage.withAssetsMonths)}.`,
    `- Aporte em ativos: ${money(contributions.average)} por mês em média (compras menos vendas), com compra em ${contributions.buyingMonths} de ${contributions.activeMonths} meses (últimos 12).`,
    `- Objetivo: ${INVESTOR_GOAL}. A carteira deve servir a isso: crescer no longo prazo e, um dia, pagar as contas sozinha.`,
    typedHorizon
      ? `- Horizonte e tolerância a perdas: ${typedHorizon}`
      : "- Horizonte e tolerância a perdas: (preencha antes de enviar. Sem isso, assuma horizonte de 10 anos ou mais e perfil moderado, e diga que assumiu.)",
  ];
}

const AVAILABLE_TITLE = "## Dinheiro disponível para novos aportes";

/**
 * O dinheiro novo do mês, como o card "O que fazer com a sobra" divide: só a fatia de investir é aporte; as
 * outras (folgas, gastos do ano, livre) têm outro destino. O da reserva é um gasto fixo, que já saiu antes da sobra.
 */
function availableSection({ surplus }: Pick<AnalysisInput, "surplus">): string[] {
  if (!surplus) {
    return [
      AVAILABLE_TITLE,
      "O app ainda não sabe a sobra deste mês (nenhum dia de trabalho lançado no ciclo). Não assuma um valor: monte o plano de aporte em percentuais e diga quanto eu precisaria sobrar por mês para ele.",
    ];
  }

  const month = monthName(surplus.month);
  if (surplus.surplus <= surplus.singles) {
    const shortfall = surplus.missing > 0 ? `: faltam ${money(surplus.missing)} para fechar as contas` : "";
    return [
      AVAILABLE_TITLE,
      `Em ${month} não sobra nada${shortfall}. Não há dinheiro novo para aportar neste mês; o plano de aporte deve partir de zero agora e dizer o que fazer quando voltar a sobrar.`,
    ];
  }

  const toInvest = surplus.shares.find((share) => share.bucket === "invest")?.amount ?? 0;
  const contribution =
    toInvest > 0
      ? `**Para aportar em ${month}: ${money(toInvest)} em investimentos de longo prazo.** As outras linhas da tabela não são para investir.`
      : `**Em ${month} nada desta sobra vai para investimentos de longo prazo.** As linhas da tabela não são para investir.`;
  const kind = surplus.isClosed
    ? "o que foi ganho menos fixos e parcelas, ciclo fechado"
    : "o que já foi ganho menos fixos e parcelas, ciclo aberto";
  const shares = surplus.shares.filter((item) => item.amount > 0);

  return [
    AVAILABLE_TITLE,
    `Vem do card “O que fazer com a sobra” do app, para ${month}. É uma regra prática que muda com o tamanho da reserva, não uma recomendação; pode questioná-la, mas use os valores de aporte abaixo como o dinheiro novo que tenho.`,
    `- Sobra de ${month}: ${money(surplus.surplus)} (${kind}).`,
    ...(surplus.held > 0 && surplus.heldFor
      ? [
          `- Antes de dividir, ${money(surplus.held)} ficam separados para ${monthName(surplus.heldFor)}, que não fecha só com o salário dele.`,
        ]
      : []),
    ...(surplus.singles > 0
      ? [
          `- Os gastos avulsos do mês (${money(surplus.singles)}) saem dessa sobra, primeiro da fatia livre; os valores abaixo são o que resta em cada uma.`,
        ]
      : []),
    "",
    ...table(
      ["Destino", "Valor", "% da sobra dividida"],
      shares.map((item) => [SURPLUS_BUCKET_LABELS[item.bucket], money(item.amount), `${item.percent}%`])
    ),
    "",
    `${contribution} O que guardo todo mês na reserva de emergência, quando há, já saiu do salário antes desta sobra.`,
  ];
}

function limitsSection(limits: AllocationCheck[], reserveCheck: ReserveCheck | null): string[] {
  if (limits.length === 0) return ["## Meus limites", "Sem ativos em carteira para medir."];

  const reserveRows = reserveCheck
    ? [
        [
          reserveCheck.withInstallments
            ? "Reserva de emergência (meses de gastos fixos mais parcelas)"
            : "Reserva de emergência (meses de gastos fixos)",
          `no mínimo ${reserveCheck.floorMonths} meses`,
          `${numberFormat.format(reserveCheck.months)} meses`,
          reserveCheck.isOk ? "dentro" : "FORA",
          reserveCheck.isOk ? "" : `guardar mais ${money(reserveCheck.missing)} a CDI`,
        ],
      ]
    : [];
  const rows = limits.map((check) => {
    const { fix } = check;
    const kind = check.kind === "max" ? "no máximo" : "no mínimo";
    const status = check.isOk ? "dentro" : "FORA";
    const detail = (() => {
      const excluded = check.excluded.map((item) => `${item.ticker} (${share(item.share)})`).join(", ");
      const outside = excluded ? `fora da conta, ouro: ${excluded}` : "";
      if (!fix) return outside;
      const offenders = check.offenders.map((item) => `${item.ticker} (${share(item.share)})`).join(", ");
      const how =
        check.kind === "max"
          ? `parar de comprar e aportar ${money(fix.contribute)} em outro lugar`
          : `aportar ${money(fix.contribute)} na classe`;
      return [offenders, how, outside].filter(Boolean).join("; ");
    })();
    return [check.label, `${kind} ${share(check.limit)}`, share(check.share), status, detail];
  });
  return [
    "## Meus limites",
    "Regras que defini para mim. A fatia é do patrimônio todo (ativos mais a reserva a CDI); ETFs contam como internacionais, menos os de ouro. Nos limites “cada ação” e “cada FII”, a fatia é a do maior. Nenhum limite é motivo para vender: passou do teto, paro de comprar e o aporte em outras classes dilui; o piso dos internacionais é meta de aporte.",
    "",
    ...table(["Limite", "Regra", "Hoje", "Situação", "Para cumprir"], [...reserveRows, ...rows]),
  ];
}

/** O resultado de verdade (com proventos e vendas), contra o CDI, e o imposto de uma venda total, estimado. */
function resultSection({ performance, tax, summary }: Pick<AnalysisInput, "performance" | "tax" | "summary">): string[] {
  const { totalGain, totalShare, dividends, bought, cdiGain, difference, annualReturn, annualCdi, firstDate, days } = performance;
  if (firstDate === null) return [];

  const versus = annualReturn !== null
    ? `- Retorno anualizado do dinheiro: ${share(annualReturn)} ao ano, contra ${share(annualCdi)} do CDI.`
    : `- Prazo de ${days} dias, curto demais para anualizar.`;
  return [
    "### Resultado e comparação com o CDI",
    `- Resultado total dos ativos (valor de hoje + vendas + proventos recebidos − compras): ${money(totalGain)} (${change(totalShare)} sobre ${money(bought)} comprados), dos quais ${money(dividends)} em proventos.`,
    `- No mesmo período e com as mesmas datas de compra e venda, o CDI a 100% teria dado ${money(cdiGain)} (bruto): a carteira ficou ${money(Math.abs(difference))} ${difference >= 0 ? "à frente" : "atrás"}.`,
    versus,
    tax.total > 0
      ? `- IR estimado se vendesse tudo hoje: ${money(tax.total)} (${tax.positions.map((item) => `${item.ticker} ${money(item.tax)}`).join(", ")}). Resultado de preço líquido: ${money(tax.netGain)}. Estimativa, sem a isenção de vendas até R$ 20 mil/mês em ações.`
      : "- Sem lucro com preço atual, então sem IR estimado.",
    summary.atCost > 0 ? `- ${summary.atCost} posição(ões) sem preço atual entram pelo custo, o que deixa o resultado de fora.` : "",
  ].filter((line) => line !== "");
}

function portfolioSection(input: AnalysisInput): string[] {
  const { summary, reserve, rates, describeClass, quotesReference } = input;
  const total = round2(summary.value + reserve.total);
  const ofTotal = (value: number) => (total > 0 ? share(value / total) : "—");

  const classRows = summary.groups.map((group) => [
    describeClass({ assetClass: group.assetClass, internationalKind: null }),
    money(group.value),
    ofTotal(group.value),
    money(group.invested),
    group.invested > 0 ? change((group.value - group.invested) / group.invested) : "—",
  ]);
  if (reserve.total > 0) classRows.push(["Reserva a CDI", money(reserve.total), ofTotal(reserve.total), "—", "—"]);

  const positionRows = summary.groups.flatMap((group) =>
    group.positions.map((position) => {
      const hasPrice = position.priceSource !== "cost";
      return [
        describeClass(position.asset),
        position.asset.ticker,
        quantityFormat.format(position.quantity),
        money(position.averagePrice),
        money(position.price),
        describePriceSource(position),
        money(position.value),
        ofTotal(position.value),
        hasPrice ? `${money(position.gain)} (${change(position.gainShare)})` : "—",
      ];
    })
  );

  const lines = [
    "## Minha carteira hoje",
    `- Patrimônio: ${money(total)} (ativos ${money(summary.value)} + reserva a CDI ${money(reserve.total)}).`,
    `- Ativos: investidos ${money(summary.invested)}, valem ${money(summary.value)}, resultado bruto ${money(summary.gain)}${
      summary.invested > 0 ? ` (${change(summary.gain / summary.invested)})` : ""
    }, sem contar proventos.`,
    quotesReference ? `- Cotações de ${quotesReference} (B3, horário de Brasília).` : "- Sem cotação datada: preços digitados ou preço médio.",
    "",
    "### Por classe",
    ...table(["Classe", "Valor", "% do patrimônio", "Investido", "Resultado"], classRows),
  ];
  if (positionRows.length > 0) {
    lines.push(
      "",
      "### Posições",
      ...table(
        ["Classe", "Ativo", "Quantidade", "Preço médio", "Preço atual", "Origem do preço", "Valor", "% do patrimônio", "Resultado"],
        positionRows
      )
    );
  }
  if (reserve.positions.length > 0) {
    lines.push(
      "",
      `### Reserva (${numberFormat.format(rates.cdiPercent)}% do CDI, com o CDI a ${numberFormat.format(rates.cdiRate)}% ao ano)`,
      ...table(
        ["Item", "Saldo estimado"],
        reserve.positions.map(({ investment, balance }) => [investment.name, money(balance)])
      )
    );
  }
  return lines;
}

function dividendsSection({ dividends, summary }: Pick<AnalysisInput, "dividends" | "summary">): string[] {
  const months = dividends.history.filter((item) => item.received > 0 || item.upcoming > 0);
  if (months.length === 0) {
    return ["## Proventos", "Nenhum provento registrado nos últimos 12 meses (yield desconhecido, não zero)."];
  }
  const received = dividends.historyReceived;
  const yields =
    summary.value > 0 && summary.invested > 0
      ? [`- Sobre o valor atual dos ativos: ${share(received / summary.value)}; sobre o que investi: ${share(received / summary.invested)}.`]
      : [];
  return [
    "## Proventos (brutos)",
    `- Recebido nos últimos 12 meses: ${money(received)}.`,
    ...yields,
    `- Anunciado e ainda a receber: ${money(dividends.announced)}.`,
    "",
    ...table(
      ["Mês", "Recebido", "A receber"],
      months.map((item) => [monthShortLabel(item.month), money(item.received), money(item.upcoming)])
    ),
  ];
}

function contributionsSection({ contributions }: Pick<AnalysisInput, "contributions">): string[] {
  const months = contributions.history.filter((item) => item.bought > 0 || item.sold > 0);
  if (months.length === 0) return ["## Aportes", "Nenhuma compra ou venda de ativos nos últimos 12 meses."];
  return [
    "## Aportes (compras e vendas de ativos)",
    ...table(
      ["Mês", "Comprei", "Vendi"],
      months.map((item) => [monthShortLabel(item.month), money(item.bought), money(item.sold)])
    ),
  ];
}

function operationsSection({ assets, describeClass }: Pick<AnalysisInput, "assets" | "describeClass">): string[] {
  const rows = assets
    .flatMap((asset) => asset.operations.map((operation) => ({ asset, operation })))
    .sort((a, b) => a.operation.date.localeCompare(b.operation.date) || a.asset.ticker.localeCompare(b.asset.ticker))
    .map(({ asset, operation }) => [
      date(operation.date),
      describeClass(asset),
      asset.ticker,
      operation.type === "buy" ? "Compra" : "Venda",
      quantityFormat.format(operation.quantity),
      money(operation.price),
      money(round2(operation.quantity * operation.price)),
    ]);
  if (rows.length === 0) return [];
  return [
    "## Histórico de operações",
    ...table(["Data", "Classe", "Ativo", "Operação", "Quantidade", "Preço", "Total"], rows),
  ];
}

/** O Markdown inteiro: papel, dados, o que pedir e como responder. */
export function buildAnalysisPrompt(input: AnalysisInput): string {
  const blocks = [
    [`# Análise da minha carteira de investimentos (dados de ${date(input.today)})`],
    ["## Seu papel", ANALYST_ROLE],
    profileSection(input),
    availableSection(input),
    limitsSection(input.limits, input.reserveCheck),
    portfolioSection(input),
    resultSection(input),
    dividendsSection(input),
    contributionsSection(input),
    operationsSection(input),
    ["## Limites destes dados", ...DATA_LIMITS.map((item) => `- ${item}`)],
    ["## O que quero de você", ...ANALYST_TASKS.map((item, index) => `${index + 1}. ${item}`)],
    ["## Como responder", ...ANSWER_FORMAT.map((item) => `- ${item}`)],
  ];
  return `${blocks.map((block) => block.join("\n")).join("\n\n")}\n`;
}
