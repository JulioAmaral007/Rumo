/**
 * O que fazer com a sobra do mês. Tudo é calculado, nada é gravado.
 *
 * Não existe percentual comprovado por estudo: o que as orientações têm em comum é a ordem (dívida cara, reserva,
 * investimento, com uma fatia livre) e, para renda que varia, um colchão separado para os meses fracos. Por isso a
 * divisão muda conforme a reserva já guardada, e o que falta nos próximos meses sai antes dela.
 */
import { round2 } from "@/lib/utils";
import type { MonthBalance } from "@/types/income";
import type {
  MonthClose,
  Reserve,
  ReserveGoal,
  SurplusBucket,
  SurplusPlan,
  SurplusShare,
  SurplusStage,
} from "@/types/overview";

/** O nome de cada fatia, o mesmo no card e no prompt de análise. */
export const SURPLUS_BUCKET_LABELS: Record<SurplusBucket, string> = {
  reserve: "Reserva de emergência",
  invest: "Investir para longe",
  buffer: "Folgas e meses fracos",
  plans: "Gastos do ano e planos",
  free: "Livre",
};

/** Quantos meses à frente são olhados para saber se a sobra de agora precisa cobrir algum. */
export const SURPLUS_LOOKAHEAD_MONTHS = 6;

/** Meses de gastos fixos da reserva cheia: o piso do que se costuma falar para renda variável (6 a 12). */
export const RESERVE_TARGET_MONTHS = 6;
/** As metas mostradas, uma de cada vez: os mesmos marcos do card "Reserva". Não mudam a divisão. */
const RESERVE_GOAL_MONTHS = [3, RESERVE_TARGET_MONTHS, 12];
/** Abaixo disso a reserva é a urgência: qualquer imprevisto vira dívida. */
const STARTER_MONTHS = 1;

interface Slice {
  bucket: SurplusBucket;
  percent: number;
}

/** Percentuais de cada fase, somando 100. O primeiro de cada lista recebe os centavos que sobram do arredondamento. */
const SPLITS: Record<SurplusStage, Slice[]> = {
  start: [
    { bucket: "reserve", percent: 70 },
    { bucket: "buffer", percent: 15 },
    { bucket: "plans", percent: 5 },
    { bucket: "free", percent: 10 },
  ],
  building: [
    { bucket: "reserve", percent: 50 },
    { bucket: "invest", percent: 15 },
    { bucket: "buffer", percent: 15 },
    { bucket: "plans", percent: 10 },
    { bucket: "free", percent: 10 },
  ],
  ready: [
    { bucket: "invest", percent: 50 },
    { bucket: "buffer", percent: 10 },
    { bucket: "plans", percent: 20 },
    { bucket: "free", percent: 20 },
  ],
};

/** Sem gastos fixos não há como medir a reserva: vale o meio do caminho. */
function getStage(savedMonths: number | null): SurplusStage {
  if (savedMonths === null) return "building";
  if (savedMonths < STARTER_MONTHS) return "start";
  return savedMonths < RESERVE_TARGET_MONTHS ? "building" : "ready";
}

/**
 * Quanto é preciso ter em mãos para o caixa não ficar negativo em nenhum dos meses seguintes: o ponto mais baixo da
 * soma corrida dos saldos. Um mês no vermelho que as sobras anteriores já pagam não pede nada.
 */
function getUpcomingNeed(upcoming: MonthBalance[]): number {
  let running = 0;
  let lowest = 0;
  for (const { balance } of upcoming) {
    running = round2(running + (balance ?? 0));
    lowest = Math.min(lowest, running);
  }
  // Sem falta, `-0` viraria um zero negativo.
  return lowest < 0 ? -lowest : 0;
}

/** Divide em centavos inteiros, para a soma das partes ser exatamente o total. */
function split(amount: number, slices: Slice[]): SurplusShare[] {
  const cents = Math.round(amount * 100);
  const parts = slices.map((slice) => Math.floor((cents * slice.percent) / 100));
  const leftover = cents - parts.reduce((sum, part) => sum + part, 0);
  return slices.map((slice, index) => ({
    ...slice,
    amount: (parts[index] + (index === 0 ? leftover : 0)) / 100,
  }));
}

/** A reserva não recebe mais do que falta para ficar cheia: o excedente vai para o investimento. */
function capReserve(shares: SurplusShare[], missing: number, total: number): SurplusShare[] {
  const reserve = shares.find((share) => share.bucket === "reserve");
  if (!reserve || reserve.amount <= missing) return shares;

  const excess = round2(reserve.amount - missing);
  const invest = shares.find((share) => share.bucket === "invest");
  const withAmount = (bucket: SurplusBucket, amount: number): SurplusShare => ({
    bucket,
    amount,
    percent: Math.round((amount / total) * 100),
  });
  const capped = shares.map((share) => {
    if (share.bucket === "reserve") return withAmount("reserve", missing);
    return share.bucket === "invest" ? withAmount("invest", round2(share.amount + excess)) : share;
  });
  // Na primeira fase não há fatia de investimento: ela nasce só para receber o excedente.
  return invest ? capped : [...capped, withAmount("invest", excess)];
}

function getReserveGoal({ saved, fixedMonthly }: Reserve): ReserveGoal | null {
  if (fixedMonthly <= 0) return null;

  const goals = RESERVE_GOAL_MONTHS.map((months) => ({ months, amount: round2(fixedMonthly * months) }));
  const next = goals.find((goal) => saved < goal.amount);
  return next ? { ...next, isReached: false } : { ...goals[goals.length - 1], isReached: true };
}

interface SurplusInput {
  balance: MonthBalance;
  /** Só existe num ciclo já fechado: aí vale o que de fato sobrou. */
  close: MonthClose | null;
  reserve: Reserve;
  /** Os saldos dos meses seguintes ao escolhido, em ordem. */
  upcoming: MonthBalance[];
  hourlyRate: number;
}

/** `null` quando não se sabe o salário do mês (mês passado sem lançamentos). */
export function getSurplusPlan({ balance, close, reserve, upcoming, hourlyRate }: SurplusInput): SurplusPlan | null {
  const surplus = close ? close.left : balance.balance;
  if (surplus === null) return null;

  const available = Math.max(0, surplus);
  const held = Math.min(available, getUpcomingNeed(upcoming));
  const divisible = round2(available - held);
  const stage = getStage(reserve.savedMonths);
  // Quanto a reserva ainda aceita até ficar cheia; `null` sem gastos fixos para medir.
  const reserveMissing =
    reserve.fixedMonthly > 0
      ? round2(Math.max(0, reserve.fixedMonthly * RESERVE_TARGET_MONTHS - reserve.saved))
      : null;
  const reserveGoal = getReserveGoal(reserve);

  let shares = divisible > 0 ? split(divisible, SPLITS[stage]) : [];
  if (reserveMissing !== null) shares = capReserve(shares, reserveMissing, divisible);
  const toReserve = shares.find((share) => share.bucket === "reserve")?.amount ?? 0;

  const goalMissing = reserveGoal ? round2(Math.max(0, reserveGoal.amount - reserve.saved)) : 0;

  const isForecast = !close && balance.income !== balance.earned;

  return {
    month: balance.month,
    surplus,
    isClosed: close !== null,
    isForecast,
    secured: isForecast ? round2(Math.max(0, (balance.earned ?? 0) - balance.expenses)) : null,
    held,
    heldFor: held > 0 ? (upcoming.find((item) => (item.balance ?? 0) < 0)?.month ?? null) : null,
    divisible,
    stage,
    shares,
    saved: reserve.saved,
    reserveGoal,
    monthsToGoal: toReserve > 0 && goalMissing > 0 ? Math.ceil(goalMissing / toReserve) : null,
    hoursToCover: !close && surplus < 0 && hourlyRate > 0 ? Math.ceil(-surplus / hourlyRate) : null,
  };
}
