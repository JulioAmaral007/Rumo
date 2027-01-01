/**
 * O que fazer com a sobra do mês. Tudo é calculado, nada é gravado.
 *
 * Não existe percentual comprovado por estudo: o que as orientações têm em comum é a ordem (dívida cara, reserva,
 * investimento, com uma fatia livre) e, para renda que varia, um colchão separado para os meses fracos. Por isso a
 * divisão muda conforme a reserva já guardada, e o que falta nos próximos meses sai antes dela.
 *
 * A reserva não é uma fatia da sobra (pedido do dono, 2027-01-01): ela recebe um valor fixo por mês, cadastrado como
 * gasto fixo, que já saiu antes de a sobra existir.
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

interface Slice {
  bucket: SurplusBucket;
  percent: number;
}

/** Percentuais de cada fase, somando 100. O primeiro de cada lista recebe os centavos que sobram do arredondamento. */
const SPLITS: Record<SurplusStage, Slice[]> = {
  // Uma parte vai para investir mesmo antes de a reserva encher, sem comprometer a sobra (pedido do dono, 2027-01-01).
  building: [
    { bucket: "invest", percent: 30 },
    { bucket: "free", percent: 70 },
  ],
  ready: [
    { bucket: "invest", percent: 50 },
    { bucket: "buffer", percent: 30 },
    { bucket: "free", percent: 20 },
  ],
};

/** De onde saem os gastos avulsos: da fatia livre e, se ela não bastar, das outras, na ordem da menos urgente. */
const SINGLES_ORDER: SurplusBucket[] = ["free", "buffer", "invest"];

/** Sem gastos fixos nem parcelas não há como medir a reserva: vale como se ainda não estivesse cheia. */
function getStage(savedMonths: number | null): SurplusStage {
  return savedMonths === null || savedMonths < RESERVE_TARGET_MONTHS ? "building" : "ready";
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

/** A divisão da sobra, dado o que fica depois de todos os gastos do mês (`afterSingles`). */
function shareOut(afterSingles: number, { reserve, singles, upcoming }: Pick<SurplusInput, "reserve" | "singles" | "upcoming">) {
  // O avulso é pago pela sobra, então não a diminui (pedido do dono, 2026-12-24).
  const surplus = round2(afterSingles + singles);
  // Só dá para separar o que resta depois dos avulsos, que já foram gastos.
  const held = Math.min(Math.max(0, afterSingles), getUpcomingNeed(upcoming));
  const divisible = Math.max(0, round2(surplus - held));
  // A mesma base do card "Reserva": fixos mais as parcelas do mês (pedido do dono, 2026-12-23).
  const stage = getStage(reserve.commitmentMonths);

  const shares = divisible > singles ? split(divisible, SPLITS[stage]) : [];
  return { surplus, held, divisible, stage, shares: deductSingles(shares, singles) };
}

const getInvestShare = (shares: SurplusShare[]) => shares.find((share) => share.bucket === "invest")?.amount ?? 0;

/** `null` quando não se sabe o salário do mês (mês passado sem lançamentos). */
export function getSurplusPlan(input: SurplusInput): SurplusPlan | null {
  const { balance, close, reserve, singles, upcoming, hourlyRate } = input;
  // Sem salário conhecido não há o que dividir; com ele, vale o que já se tem (o ganho lançado menos as contas), e não
  // a sobra prevista (pedido do dono, 2026-12-21): o que ainda não entrou só aparece quando entrar.
  if (balance.balance === null) return null;
  const afterSingles = close ? close.left : round2((balance.earned ?? 0) - balance.expenses);
  const missing = Math.max(0, round2(-afterSingles));
  const { surplus, held, divisible, stage, shares } = shareOut(afterSingles, input);

  return {
    month: balance.month,
    surplus,
    isClosed: close !== null,
    held,
    heldFor: held > 0 ? (upcoming.find((item) => (item.balance ?? 0) < 0)?.month ?? null) : null,
    divisible,
    stage,
    shares,
    // No ciclo aberto vale o mês inteiro: pela sobra de agora, a escolha dos papéis mudaria a cada dia lançado.
    investPlanned: getInvestShare(close ? shares : shareOut(balance.balance, input).shares),
    singles,
    missing,
    saved: reserve.saved,
    reserveGoal: getReserveGoal(reserve),
    hoursToCover: !close && missing > 0 && hourlyRate > 0 ? Math.ceil(missing / hourlyRate) : null,
  };
}
