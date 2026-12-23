import { addDaysToDate, dateInMonth, daysInMonth, shiftMonth } from "@/lib/month";
import * as incomeRepository from "@/repositories/income.repository";
import type { ClosingDayInput, CycleDatesInput } from "@/schemas/pay-cycle.schema";
import type { PayCycle, PayCycleRules } from "@/types/income";
import type { MonthKey } from "@/types/month";

/** Sem nada configurado, o salário fecha no dia 25. */
const DEFAULT_CLOSING_DAY = 25;

// ---------------------------------------------------------------------------------------------------------------
// Cálculos (funções puras)

/** O dia de fechamento que vale no mês: o da mudança mais recente até ele. */
export function getClosingDay(month: MonthKey, { closingDays }: PayCycleRules): number {
  const since = Object.keys(closingDays)
    .filter((key) => key <= month)
    .sort()
    .at(-1);
  return since ? closingDays[since] : DEFAULT_CLOSING_DAY;
}

/** Quando o ciclo do mês fecharia sem data própria. */
function getRuleEnd(month: MonthKey, rules: PayCycleRules): string {
  return dateInMonth(month, Math.min(getClosingDay(month, rules), daysInMonth(month)));
}

export function getCycleEnd(month: MonthKey, rules: PayCycleRules): string {
  return rules.ends[month] ?? getRuleEnd(month, rules);
}

/** O salário de um mês é o ciclo que fecha nele; começa no dia seguinte ao fechamento do anterior. */
export function getPayCycle(month: MonthKey, rules: PayCycleRules): PayCycle {
  return {
    month,
    start: addDaysToDate(getCycleEnd(shiftMonth(month, -1), rules), 1),
    end: getCycleEnd(month, rules),
  };
}

/** Em qual salário entra o que foi ganho em `date`. */
export function getPayMonth(date: string, rules: PayCycleRules): MonthKey {
  const month = date.slice(0, 7);
  return date > getCycleEnd(month, rules) ? shiftMonth(month, 1) : month;
}

/** Novo dia de fechamento de `fromMonth` em diante: os ciclos anteriores não mudam, as mudanças posteriores saem. */
export function withClosingDay(rules: PayCycleRules, { fromMonth, day }: ClosingDayInput): PayCycleRules {
  const closingDays = Object.fromEntries(Object.entries(rules.closingDays).filter(([month]) => month < fromMonth));
  if (getClosingDay(fromMonth, { ...rules, closingDays }) !== day) closingDays[fromMonth] = day;
  return { ...rules, closingDays };
}

/** O fechamento de um mês só; igual ao da regra, não precisa ser guardado. */
function withCycleEnd(rules: PayCycleRules, month: MonthKey, end: string): PayCycleRules {
  const ends = { ...rules.ends };
  if (end === getRuleEnd(month, rules)) delete ends[month];
  else ends[month] = end;
  return { ...rules, ends };
}

/** As datas de um ciclo: o início é o dia seguinte ao fechamento do anterior, então é ele que muda junto. */
export function withCycleDates(rules: PayCycleRules, { month, start, end }: CycleDatesInput): PayCycleRules {
  const previous = withCycleEnd(rules, shiftMonth(month, -1), addDaysToDate(start, -1));
  return withCycleEnd(previous, month, end);
}

/** O ciclo volta a fechar no dia da regra. */
export function withoutCycleEnd(rules: PayCycleRules, month: MonthKey): PayCycleRules {
  return withCycleEnd(rules, month, getRuleEnd(month, rules));
}

// ---------------------------------------------------------------------------------------------------------------
// Gravações

export async function setClosingDay(input: ClosingDayInput): Promise<void> {
  await incomeRepository.savePayCycle(withClosingDay(incomeRepository.readIncome().payCycle, input));
}

export async function setCycleDates(input: CycleDatesInput): Promise<void> {
  await incomeRepository.savePayCycle(withCycleDates(incomeRepository.readIncome().payCycle, input));
}

export async function resetCycle(month: MonthKey): Promise<void> {
  await incomeRepository.savePayCycle(withoutCycleEnd(incomeRepository.readIncome().payCycle, month));
}
