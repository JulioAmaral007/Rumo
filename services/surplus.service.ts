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
  buffer: "Folgas e gastos do ano",
  free: "Livre",
};

/** Quantos meses à frente são olhados para saber se a sobra de agora precisa cobrir algum. */
export const SURPLUS_LOOKAHEAD_MONTHS = 6;

/** Meses de fixos e parcelas da reserva cheia: o piso do que se costuma falar para renda variável (6 a 12). */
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
    { bucket: "buffer", percent: 20 },
    { bucket: "free", percent: 10 },
  ],
  building: [
    { bucket: "reserve", percent: 70 },
    // 15 e 15 a pedido do dono (2026-12-24); eram 20 e 10.
    { bucket: "invest", percent: 15 },
    { bucket: "free", percent: 15 },
  ],
  ready: [
    { bucket: "invest", percent: 50 },
    { bucket: "buffer", percent: 30 },
    { bucket: "free", percent: 20 },
  ],
};

/** De onde saem os gastos avulsos: da fatia livre e, se ela não bastar, das outras, da menos urgente à reserva. */
const SINGLES_ORDER: SurplusBucket[] = ["free", "buffer", "invest", "reserve"];

/** Sem gastos fixos nem parcelas não há como medir a reserva: vale o meio do caminho. */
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
    usedBySingles: 0,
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
    usedBySingles: 0,
  });
  const capped = shares.map((share) => {
    if (share.bucket === "reserve") return withAmount("reserve", missing);
    return share.bucket === "invest" ? withAmount("invest", round2(share.amount + excess)) : share;
  });
  // Na primeira fase não há fatia de investimento: ela nasce só para receber o excedente.
  return invest ? capped : [...capped, withAmount("invest", excess)];
}

/**
 * O gasto avulso é dinheiro livre já usado: sai da fatia livre, não de todas (pedido do dono, 2026-12-24). O que passar
 * dela sai das seguintes, para as partes continuarem somando o que de fato há.
 */
function deductSingles(shares: SurplusShare[], singles: number): SurplusShare[] {
  let remaining = singles;
  const used = new Map<SurplusBucket, number>();
  for (const bucket of SINGLES_ORDER) {
    const amount = shares.find((share) => share.bucket === bucket)?.amount ?? 0;
    const taken = Math.min(amount, remaining);
    used.set(bucket, taken);
    remaining = round2(remaining - taken);
  }
  return shares.map((share) => {
    const usedBySingles = used.get(share.bucket) ?? 0;
    return { ...share, amount: round2(share.amount - usedBySingles), usedBySingles };
  });
}

function getReserveGoal({ saved, commitmentMonthly }: Reserve): ReserveGoal | null {
  if (commitmentMonthly <= 0) return null;

  const goals = RESERVE_GOAL_MONTHS.map((months) => ({ months, amount: round2(commitmentMonthly * months) }));
  const next = goals.find((goal) => saved < goal.amount);
  return next ? { ...next, isReached: false } : { ...goals[goals.length - 1], isReached: true };
}

interface SurplusInput {
  balance: MonthBalance;
  /** Só existe num ciclo já fechado: aí vale o que de fato sobrou. */
  close: MonthClose | null;
  reserve: Reserve;
  /** Os gastos avulsos do mês (já dentro de `balance.expenses`). */
  singles: number;
  /** Os saldos dos meses seguintes ao escolhido, em ordem. */
  upcoming: MonthBalance[];
  hourlyRate: number;
}

/** `null` quando não se sabe o salário do mês (mês passado sem lançamentos). */
export function getSurplusPlan({
  balance,
  close,
  reserve,
  singles,
  upcoming,
  hourlyRate,
}: SurplusInput): SurplusPlan | null {
  // Sem salário conhecido não há o que dividir; com ele, vale o que já se tem (o ganho lançado menos as contas), e não
  // a sobra prevista (pedido do dono, 2026-12-21): o que ainda não entrou só aparece quando entrar.
  if (balance.balance === null) return null;
  const afterSingles = close ? close.left : round2((balance.earned ?? 0) - balance.expenses);
  // O avulso é pago pela sobra, então não a diminui (pedido do dono, 2026-12-24).
  const surplus = round2(afterSingles + singles);
  const missing = Math.max(0, round2(-afterSingles));

  // Só dá para separar o que resta depois dos avulsos, que já foram gastos.
  const available = Math.max(0, afterSingles);
  const held = Math.min(available, getUpcomingNeed(upcoming));
  const divisible = Math.max(0, round2(surplus - held));
  // A mesma base do card "Reserva": fixos mais as parcelas do mês (pedido do dono, 2026-12-23).
  const stage = getStage(reserve.commitmentMonths);
  // Quanto a reserva ainda aceita até ficar cheia; `null` sem gasto para medir.
  const reserveMissing =
    reserve.commitmentMonthly > 0
      ? round2(Math.max(0, reserve.commitmentMonthly * RESERVE_TARGET_MONTHS - reserve.saved))
      : null;
  const reserveGoal = getReserveGoal(reserve);

  let shares = divisible > singles ? split(divisible, SPLITS[stage]) : [];
  if (reserveMissing !== null) shares = capReserve(shares, reserveMissing, divisible);
  shares = deductSingles(shares, singles);
  const toReserve = shares.find((share) => share.bucket === "reserve")?.amount ?? 0;

  const goalMissing = reserveGoal ? round2(Math.max(0, reserveGoal.amount - reserve.saved)) : 0;

  return {
    month: balance.month,
    surplus,
    isClosed: close !== null,
    held,
    heldFor: held > 0 ? (upcoming.find((item) => (item.balance ?? 0) < 0)?.month ?? null) : null,
    divisible,
    stage,
    shares,
    singles,
    missing,
    saved: reserve.saved,
    reserveGoal,
    monthsToGoal: toReserve > 0 && goalMissing > 0 ? Math.ceil(goalMissing / toReserve) : null,
    hoursToCover: !close && missing > 0 && hourlyRate > 0 ? Math.ceil(missing / hourlyRate) : null,
  };
}
