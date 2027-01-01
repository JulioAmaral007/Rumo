/**
 * Marcar contas como pagas no painel, com o que isso faz em outras áreas: a Reserva soma no dinheiro guardado e a parte
 * da casa marca o "Já pagou" da pessoa lá (pedidos do dono, 2027-01-01).
 */
import { canOpenHouse } from "@/lib/house-access";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { readAllExpenses } from "@/repositories/expense.repository";
import * as houseRepository from "@/repositories/house.repository";
import { readIncome } from "@/repositories/income.repository";
import { readPortfolio } from "@/repositories/investment.repository";
import type { Expense } from "@/types/expense";
import type { MonthKey } from "@/types/month";

import { setAllPaid, summarizeMonth } from "./expense.service";
import { HOUSE_SHARE_ID } from "./house-share.service";
import { getDepositChange } from "./investment.service";
import { getSavingsMonth } from "./overview.service";
import { getReserveDeposit } from "./reserve-expense.service";

/** Quanto entra na reserva (negativo: sai). Uma conta que já estava assim não conta: repetir não deposita de novo. */
function getDeposit(expenses: Expense[], month: MonthKey, paid: boolean): number {
  const changing = expenses.filter((expense) => expense.paidMonths.includes(month) !== paid);
  const amount = getReserveDeposit(summarizeMonth(changing, month));
  return paid ? amount : -amount;
}

/**
 * Em que mês o depósito entra: o do guardado que o card "Reserva" mostra com o mês da conta na tela, para o número mudar
 * ali (pedido do dono, 2027-01-01). Uma conta marcada antes do tempo entra hoje: o dinheiro já está guardado.
 */
function getDepositMonth(month: MonthKey, today: string): MonthKey {
  const savingsMonth = getSavingsMonth(month, readIncome().payCycle, today);
  const currentMonth = currentMonthKey(today);
  return savingsMonth < currentMonth ? savingsMonth : currentMonth;
}

async function setHouseSharePaid(month: MonthKey, isPaid: boolean): Promise<void> {
  const link = houseRepository.readLinkedHouse();
  if (!link || !canOpenHouse(link)) throw new Error("Sem acesso para marcar na casa");
  await houseRepository.setPaid({ month, person: link.person, isPaid });
}

/** Marca (ou desmarca) as contas do mês e devolve quanto entrou na reserva. */
export async function setPaid(
  ids: readonly string[],
  month: MonthKey,
  paid: boolean,
  today = todayDateValue()
): Promise<number> {
  const ownIds = ids.filter((id) => id !== HOUSE_SHARE_ID);
  const deposit = getDeposit(
    readAllExpenses().filter((expense) => ownIds.includes(expense.id)),
    month,
    paid
  );
  const savings = deposit === 0 ? null : getDepositChange(readPortfolio(), deposit, getDepositMonth(month, today));

  const writes: Promise<void>[] = [];
  if (ownIds.length > 0) writes.push(setAllPaid(ownIds, month, paid, savings));
  if (ownIds.length < ids.length) writes.push(setHouseSharePaid(month, paid));
  await Promise.all(writes);
  return savings ? deposit : 0;
}
