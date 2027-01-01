import { round2 } from "@/lib/utils";
import type { MonthSummary, Occurrence } from "@/types/expense";
import type { CycleEarnings } from "@/types/income";

import { sortByAmount } from "./expense.service";

/** Uma conta no caminho do salário, no ponto em que o que foi ganho paga ela e todas as anteriores. */
export interface RouteStop {
  id: string;
  name: string;
  amount: number;
  /** A soma das contas até esta, ela inclusa: é o quanto se precisa ter ganho para passar por ela. */
  position: number;
  isCovered: boolean;
  /** Quanto falta ganhar para cobri-la; zero quando já está coberta. */
  missing: number;
  isInstallment: boolean;
}

/** O salário do mês como um caminho, em reais: a saída é zero e a chegada, o que se vai receber. */
export interface SalaryRoute {
  earned: number;
  /** O salário previsto no ritmo escolhido. */
  arrival: number;
  /** arrival − contas: positivo sobra, negativo falta. */
  leftover: number;
  bills: number;
  /** O fim do desenho: cabe o ritmo mais puxado e todas as contas, para a chegada andar sem mudar a escala. */
  length: number;
  stops: RouteStop[];
  /** A primeira conta ainda descoberta. */
  nextStop: (RouteStop & { minutes: number }) | null;
  /** Onde cada dia de trabalho termina, lançado ou não (sem o último, que é a chegada). */
  dayMarks: number[];
  /** O dia em que o caminho passa da última conta; `null` sem contas ou se o ciclo não basta. */
  coveredOn: string | null;
  /** Quantos dias de trabalho faltam para pagar as contas; `null` se nem todos bastam. */
  daysToCover: number | null;
  /** Dias de hoje em diante sem lançamento: são eles que o ritmo muda. */
  daysAhead: number;
}

interface SalaryRouteInput {
  earnings: CycleEarnings;
  summary: Pick<MonthSummary, "fixed" | "installments" | "singles" | "total">;
  hourlyRate: number;
  /** Horas em cada dia que ainda vem: a jornada combinada ou a que a pessoa quer experimentar. */
  hoursPerDay: number;
  /** A maior jornada que a tela oferece. */
  maxHoursPerDay: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
}

/** Folga depois do fim, para a chegada não encostar na ponta da rota. */
const LENGTH_MARGIN = 1.02;

/** As paradas vão da conta mais barata para a mais cara, sem separar fixos, parcelas e avulsos (pedido do dono). */
function inRouteOrder({ fixed, installments, singles }: SalaryRouteInput["summary"]): Occurrence[] {
  return sortByAmount([...fixed, ...installments, ...singles], "asc");
}

/** O salário e as contas do mês num caminho só. Num mês passado sem lançamento não há salário: só as contas. */
export function getSalaryRoute(input: SalaryRouteInput): SalaryRoute {
  const { earnings, summary, hourlyRate, hoursPerDay, maxHoursPerDay, today } = input;
  const earned = earnings.total;
  const bills = summary.total;
  const paceValue = round2(hourlyRate * hoursPerDay);
  const maxPaceValue = round2(hourlyRate * maxHoursPerDay);

  const dayMarks: number[] = [];
  let arrival = 0;
  let farthest = 0;
  let daysAhead = 0;
  let coveredOn: string | null = null;
  const openValues: number[] = [];

  for (const { date, amount, planned } of earnings.isUnknown ? [] : earnings.days) {
    const isAhead = amount === null && planned > 0 && date >= today;
    // Um dia que já passou sem lançamento continua valendo a jornada combinada, como no previsto.
    const value = amount ?? (isAhead ? paceValue : planned);
    if (isAhead) daysAhead += 1;
    if (amount === null && planned > 0) openValues.push(value);
    if (value > 0) {
      arrival = round2(arrival + value);
      dayMarks.push(arrival);
    }
    farthest = round2(farthest + (isAhead ? Math.max(maxPaceValue, value) : value));
    if (coveredOn === null && bills > 0 && arrival >= bills) coveredOn = date;
  }

  let position = 0;
  const stops = inRouteOrder(summary)
    .filter(({ amount }) => amount > 0)
    .map(({ expense, amount }): RouteStop => {
      position = round2(position + amount);
      const missing = round2(Math.max(0, position - earned));
      return {
        id: expense.id,
        name: expense.name,
        amount,
        position,
        isCovered: missing === 0,
        missing,
        isInstallment: expense.kind === "installment",
      };
    });
  const next = stops.find((stop) => !stop.isCovered);

  const missing = round2(Math.max(0, bills - earned));
  let daysToCover: number | null = missing > 0 ? null : 0;
  let sum = 0;
  for (let index = 0; daysToCover === null && index < openValues.length; index++) {
    sum = round2(sum + openValues[index]);
    if (sum >= missing) daysToCover = index + 1;
  }

  return {
    earned,
    arrival,
    leftover: round2(arrival - bills),
    bills,
    length: Math.max(1, farthest, bills) * LENGTH_MARGIN,
    stops,
    nextStop: next ? { ...next, minutes: hourlyRate > 0 ? Math.ceil(round2((next.missing / hourlyRate) * 60)) : 0 } : null,
    dayMarks: dayMarks.slice(0, -1),
    coveredOn,
    daysToCover,
    daysAhead,
  };
}

/** Uma hora a menos, a jornada combinada e até duas a mais. */
const PACE_STEPS = [-1, 0, 1, 2];
const MAX_HOURS = 24;

/** As jornadas que "E se eu trabalhar por dia" oferece, em horas. */
export function getPaceOptions(hoursPerDay: number): number[] {
  return PACE_STEPS.map((step) => hoursPerDay + step).filter((hours) => hours > 0 && hours <= MAX_HOURS);
}
