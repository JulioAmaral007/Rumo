/**
 * A parte da casa nos gastos de quem está ligado a ela (`supabase/add-house-link.sql`). A casa mora em outra conta:
 * a linha é calculada a cada leitura, nunca gravada, e por isso não entra no backup. Marcá-la como paga grava o "Já
 * pagou" da pessoa na própria casa (`bill-payment.service.ts`).
 */
import { dayMonthLabel, monthName, shiftMonth } from "@/lib/month";
import type { Expense, FixedExpense } from "@/types/expense";
import type { LinkedHouse } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { getHouseMonth, getInvoiceCycle, getInvoiceMonth } from "./house-summary.service";

export const HOUSE_SHARE_ID = "house-share";
const HOUSE_SHARE_NAME = "Contas de casa";

export function isHouseShare(expense: Expense): boolean {
  return expense.id === HOUSE_SHARE_ID;
}

/**
 * O mês que serve de base para a fatura aberta e os que ainda vêm: o de maior valor entre o último fechado e o atual
 * (pedido do dono). A fatura aberta começa quase vazia, então só vale quando já passou da fechada. O próprio mês futuro
 * não serve: as compras do cartão dele ainda não existem.
 */
function getEstimateBase({ house }: LinkedHouse, today: string): MonthKey {
  const current = getInvoiceMonth(today);
  const lastClosed = shiftMonth(current, -1);
  return getHouseMonth(house, current).share > getHouseMonth(house, lastClosed).share ? current : lastClosed;
}

/** A parte da pessoa como um gasto fixo: o valor real nas faturas fechadas e a estimativa da aberta em diante. */
function toExpense(link: LinkedHouse, today: string): FixedExpense {
  const { house, person, startMonth } = link;
  const current = getInvoiceMonth(today);
  const amounts: Record<MonthKey, number> = {};
  let month = startMonth;
  for (; month < current; month = shiftMonth(month, 1)) amounts[month] = getHouseMonth(house, month).share;
  // O último valor vale para todos os meses seguintes.
  amounts[month] = getHouseMonth(house, getEstimateBase(link, today)).share;

  return {
    id: HOUSE_SHARE_ID,
    kind: "fixed",
    name: HOUSE_SHARE_NAME,
    startMonth,
    endMonth: null,
    paidMonths: Object.keys(house.settings.paid).filter((key) => house.settings.paid[key]?.includes(person)),
    amounts,
    overrides: {},
    createdAt: "",
    updatedAt: "",
    deletedAt: null,
  };
}

/** Os gastos da conta mais a parte da casa. Sem vínculo, ou com a casa vazia, devolve os mesmos. */
export function withHouseShare(expenses: Expense[], link: LinkedHouse | null, today: string): Expense[] {
  if (!link) return expenses;
  const share = toExpense(link, today);
  return Object.values(share.amounts).some((amount) => amount > 0) ? [...expenses, share] : expenses;
}

/** De onde vem o valor do mês: fatura fechada, a aberta até agora ou estimativa. `null` sem vínculo. */
export function describeHouseShare(link: LinkedHouse | null, month: MonthKey, today: string): string | null {
  if (!link) return null;
  const current = getInvoiceMonth(today);
  if (month < current) return "Fatura da casa fechada";
  const base = getEstimateBase(link, today);
  const estimate = `Estimativa, pelo valor de ${monthName(base)}`;
  if (month > current) return estimate;
  const closing = `a fatura da casa fecha em ${dayMonthLabel(getInvoiceCycle(month).end)}`;
  return base === current ? `Até agora: ${closing}` : `${estimate}: ${closing}`;
}
