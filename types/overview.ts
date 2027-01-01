import type { AssetClass } from "./asset";
import type { MonthKey } from "./month";

/** O resultado de um mês cujo ciclo de salário já fechou: o que se previa, o que entrou e o que sobrou. */
export interface MonthClose {
  month: MonthKey;
  /** Primeiro e último dia do ciclo ("YYYY-MM-DD"). */
  start: string;
  end: string;
  /** O salário se todos os dias úteis tivessem a jornada combinada (com o valor da hora e a jornada de hoje). */
  planned: number;
  /** O que foi lançado no ciclo. */
  earned: number;
  /** earned − planned: positivo rendeu mais que o plano. */
  difference: number;
  expenses: number;
  /** O que o plano deixava sobrar: planned − expenses. */
  plannedLeft: number;
  /** O que de fato sobrou: earned − expenses. */
  left: number;
  /** Dias úteis do ciclo sem nenhum lançamento: contam como zero no "entrou". */
  unloggedDays: number;
  /** Dias úteis lançados como "não trabalhei". */
  daysOff: number;
  /** Dias com ganho (úteis ou não). */
  workedDays: number;
}

/** Quantos meses de gastos fixos o que se guardou sustenta. */
export interface Reserve {
  /** O que há guardado no mês (renda fixa, estimado). */
  saved: number;
  /** O que as ações, FIIs, ETFs e o Tesouro custaram: sem cotação, para não depender da brapi. */
  assetsAtCost: number;
  /** Os gastos fixos, sem o que vai para a reserva (`reserve-expense.service.ts`). */
  fixedMonthly: number;
  /** O valor fixo que vai para a reserva no mês; 0 sem esse gasto. */
  monthlyDeposit: number;
  /** Fixos mais as parcelas do mês. */
  commitmentMonthly: number;
  /** `null` sem gastos fixos. */
  savedMonths: number | null;
  withAssetsMonths: number | null;
  /** O guardado contra fixos e parcelas juntos: a base do card "Reserva" e do piso da reserva nos limites. */
  commitmentMonths: number | null;
  /** O guardado mais os ativos pelo custo, contra fixos e parcelas. */
  commitmentWithAssetsMonths: number | null;
  hasAnything: boolean;
}

/** O piso da reserva de emergência, em meses de gastos fixos mais as parcelas em andamento. */
export interface ReserveCheck {
  /** O mínimo, em meses. */
  floorMonths: number;
  /** Quantos meses desse custo o guardado a CDI sustenta. */
  months: number;
  isOk: boolean;
  /** Quanto falta guardar para chegar ao piso; 0 quando cumpre. */
  missing: number;
  /** O custo de um mês: fixos mais parcelas. */
  monthly: number;
  /** Há parcelas no mês: o piso cai quando elas acabarem. */
  withInstallments: boolean;
}

/** Em que ponto está a reserva: menos de 6 meses de fixos e parcelas, ou 6 ou mais. */
export type SurplusStage = "building" | "ready";

/** Os destinos da sobra: folgas e gastos do ano, investimento e dinheiro livre. A reserva é um gasto fixo, não uma fatia. */
export type SurplusBucket = "buffer" | "invest" | "free";

export interface SurplusShare {
  bucket: SurplusBucket;
  /** Parte da sobra antes dos avulsos, de 0 a 100. */
  percent: number;
  /** O que fica na fatia, já sem os avulsos. */
  amount: number;
  /** Quanto dos gastos avulsos do mês saiu desta fatia. */
  usedBySingles: number;
}

/** A meta da reserva que o card mostra: o primeiro marco ainda não alcançado. */
export interface ReserveGoal {
  /** Meses de fixos e parcelas do marco. */
  months: number;
  amount: number;
  /** Só no último marco: já foi alcançado e não há próximo. */
  isReached: boolean;
}

/** A sugestão do que fazer com a sobra do mês. */
export interface SurplusPlan {
  month: MonthKey;
  /**
   * O que já se tem no mês: ganho lançado − fixos e parcelas; negativo quando falta. Nunca a sobra prevista. Os avulsos
   * ficam de fora: é a sobra que paga por eles.
   */
  surplus: number;
  /** O ciclo já fechou: a sobra é a que de fato houve. */
  isClosed: boolean;
  /** Separado antes de dividir, para os meses seguintes que não fecham. */
  held: number;
  /** O primeiro desses meses. */
  heldFor: MonthKey | null;
  /** surplus − held, nunca negativo: a base dos percentuais. */
  divisible: number;
  stage: SurplusStage;
  /** Somam `divisible` − `singles`: os avulsos já saíram, primeiro da fatia livre. Vazio se eles usam tudo. */
  shares: SurplusShare[];
  /** A fatia de investir do mês inteiro: pela sobra prevista no ciclo aberto, pela real no fechado. */
  investPlanned: number;
  /** Os gastos avulsos do mês, pagos pela sobra. */
  singles: number;
  /** Quanto falta para pagar tudo, avulsos inclusive; 0 quando a sobra dá conta. */
  missing: number;
  /** O que há guardado hoje no mês escolhido. */
  saved: number;
  /** `null` sem gastos fixos nem parcelas. */
  reserveGoal: ReserveGoal | null;
  /** Horas de trabalho que cobrem o que falta; só num ciclo aberto no vermelho. */
  hoursToCover: number | null;
}

/** Um papel em que investir a fatia do mês. */
export interface InvestmentPick {
  assetClass: AssetClass;
  /** O código ou o nome do título. */
  label: string;
  /** O nome da empresa ou do fundo; no título, a taxa. */
  name: string;
  amount: number;
  /** Unidades e preço da pesquisa; `null` no que se compra por valor (Tesouro e cripto). */
  quantity: number | null;
  price: number | null;
  /** Quanto o preço está abaixo do menor preço teto (0,2 = 20%); `null` sem preço teto. */
  margin: number | null;
  reason: string;
  risks: string;
}

/** No que investir a fatia "Investir" da sobra do mês. */
export interface MonthlyInvestment {
  amount: number;
  picks: InvestmentPick[];
  /** O que não coube em nenhum papel. */
  leftover: number;
  /** O dia da pesquisa de onde vêm os papéis e os preços. */
  researchedAt: string;
  /** A pesquisa é a do próprio mês; senão, a última importada antes dele. */
  isCurrent: boolean;
}

/** Quanto dos gastos fixos os proventos recebidos cobrem. */
export interface PassiveCoverage {
  /** Média mensal recebida (bruta), contando desde o primeiro mês com provento nos 12 até o escolhido. */
  monthlyAverage: number;
  /** Quantos meses entram na média; 0 sem nenhum provento recebido. */
  monthsCounted: number;
  /** Os gastos fixos do mês escolhido. */
  fixedMonthly: number;
  /** `monthlyAverage / fixedMonthly` (1 = cobre tudo); `null` sem gastos fixos ou sem provento. */
  share: number | null;
}

/** Uma semana completa (segunda a domingo) com treino e trabalho. */
export interface TrainingWeek {
  /** A segunda-feira ("YYYY-MM-DD"). */
  start: string;
  /** Dias com ao menos um exercício registrado. */
  trainings: number;
  /** Horas trabalhadas, em minutos. */
  minutes: number;
}

/** Uma das últimas semanas na tela do treino, inclusive a que está em andamento. */
export interface TrainingWeekSummary extends TrainingWeek {
  /** O domingo. */
  end: string;
  /** Quantos dias de treino a semana pede. */
  planned: number;
  isCurrent: boolean;
}

interface TrainingGroup {
  weeks: number;
  /** Média de minutos trabalhados por semana. */
  averageMinutes: number;
}

/** Semanas com mais treino contra semanas com menos: o que se vê, não o que causa. */
export interface TrainingComparison {
  /** Treinar em ao menos tantos dias da semana põe a semana no grupo "mais". */
  threshold: number;
  more: TrainingGroup;
  less: TrainingGroup;
}

export interface TrainingLink {
  /** As semanas que dá para comparar, da mais antiga para a mais nova. */
  weeks: TrainingWeek[];
  /** Quantas semanas são necessárias para começar a comparar. */
  needed: number;
  /** `null` com poucas semanas ou quando o treino foi sempre igual. */
  comparison: TrainingComparison | null;
  hasWorkout: boolean;
}
