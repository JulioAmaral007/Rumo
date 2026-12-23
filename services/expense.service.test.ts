import { beforeEach, describe, expect, it, vi } from "vitest";

import { currentMonthKey, getDueDate } from "@/lib/month";
import { dataStore } from "@/repositories/data-store";
import { readAllExpenses } from "@/repositories/expense.repository";
import { toIncome } from "@/repositories/rows";
import type { Expense, Occurrence, TimelineRow } from "@/types/expense";
import type { BackupFile } from "@/schemas/backup.schema";
import { EMPTY_HOUSE } from "@/schemas/house.schema";
import { EMPTY_INCOME } from "@/schemas/income.schema";
import { EMPTY_PORTFOLIO } from "@/schemas/investment.schema";
import { EMPTY_SUGGESTIONS } from "@/schemas/suggestion.schema";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import type { AppData } from "@/types/app-data";

import { restoreBackup, createBackup } from "./backup.service";
import { getAxisScale, getBreakdown, getInsights, getTimeline } from "./chart.service";
import {
  averageSingleTotal,
  createExpense,
  editExpense,
  getContinuingInstallments,
  getForecast,
  getOpenInstallmentsTotal,
  setPaid,
  sortByAmount,
  sortTimeline,
  stopExpense,
  summarizeMonth,
  undoRemoval,
} from "./expense.service";
import {
  getBalance,
  getBalances,
  getCycleEarnings,
  getEarningsGoal,
  getPayCycle,
  getPayMonth,
  getShortMonths,
  removeDailyEarning,
  restoreDailyEarning,
  setDailyHours,
  setWorkSettings,
} from "./income.service";
import { readIncome } from "@/repositories/income.repository";
import { setDailyHoursAction } from "@/actions/income.actions";
import { formatHours, parseHoursInput } from "@/lib/hours";

/** O banco em memória: os testes rodam em Node, sem Supabase. As gravações valem na cópia do app. */
const remote = vi.hoisted(() => ({ data: undefined as AppData | undefined }));

vi.mock("@/repositories/database", () => ({
  fetchAppData: async () => structuredClone(remote.data),
  replaceData: async ({ expenses, income, investments, assets, workout, suggestions, house }: BackupFile) => {
    const portfolio = investments ?? remote.data?.portfolio ?? EMPTY_PORTFOLIO;
    remote.data = structuredClone({
      expenses,
      income,
      portfolio,
      assets: assets ?? remote.data?.assets ?? [],
      workout: workout ?? remote.data?.workout ?? EMPTY_WORKOUT,
      suggestions: suggestions ?? remote.data?.suggestions ?? EMPTY_SUGGESTIONS,
      house: house ?? remote.data?.house ?? EMPTY_HOUSE,
    });
  },
  insertExpense: async () => {},
  updateExpense: async () => {},
  upsertWorkDay: async () => {},
  deleteWorkDay: async () => {},
  saveWorkSettings: async () => {},
  saveYieldSettings: async () => {},
  upsertInvestment: async () => {},
  deleteInvestment: async () => {},
}));

/** Banco vazio, já carregado. */
async function resetData() {
  remote.data = structuredClone({
    expenses: [],
    income: EMPTY_INCOME,
    portfolio: EMPTY_PORTFOLIO,
    assets: [],
    workout: EMPTY_WORKOUT,
    suggestions: EMPTY_SUGGESTIONS,
    house: EMPTY_HOUSE,
  });
  await dataStore.refresh();
}

beforeEach(resetData);

const only = () => readAllExpenses()[0];
const totalIn = (month: string) => summarizeMonth(readAllExpenses(), month).total;

describe("gasto fixo", () => {
  beforeEach(() => createExpense({ kind: "fixed", month: "2026-11", name: "Internet", amount: 100 }));

  it("se repete a partir do mês em que foi criado, inclusive em outros anos", () => {
    expect(totalIn("2026-10")).toBe(0);
    expect(totalIn("2026-11")).toBe(100);
    expect(totalIn("2028-03")).toBe(100);
  });

  it("reajuste daqui pra frente preserva os meses anteriores", async () => {
    await editExpense(only().id, { kind: "fixed", month: "2027-01", name: "Internet", amount: 120, scope: "forward" });
    expect([totalIn("2026-12"), totalIn("2027-01"), totalIn("2027-06")]).toEqual([100, 120, 120]);
  });

  it("valor só de um mês não afeta os vizinhos", async () => {
    await editExpense(only().id, { kind: "fixed", month: "2026-12", name: "Internet", amount: 150, scope: "month" });
    expect([totalIn("2026-11"), totalIn("2026-12"), totalIn("2027-01")]).toEqual([100, 150, 100]);
  });

  it("renomear não apaga um reajuste futuro", async () => {
    await editExpense(only().id, { kind: "fixed", month: "2027-03", name: "Internet", amount: 130, scope: "forward" });
    await editExpense(only().id, { kind: "fixed", month: "2026-11", name: "Fibra", amount: 100, scope: "forward" });
    expect([only().name, totalIn("2027-03")]).toEqual(["Fibra", 130]);
  });

  it("encerrar mantém o passado e pode ser desfeito", async () => {
    const snapshot = await stopExpense(only().id, "2027-01");
    expect([totalIn("2026-12"), totalIn("2027-01")]).toEqual([100, 0]);
    await undoRemoval(snapshot);
    expect(totalIn("2027-01")).toBe(100);
  });

  it("encerrar no primeiro mês remove o gasto", async () => {
    await stopExpense(only().id, "2026-11");
    expect(only().deletedAt).not.toBeNull();
    expect(totalIn("2026-11")).toBe(0);
  });
});

describe("compra parcelada", () => {
  it("separa as que seguem depois do mês da que está na última parcela", async () => {
    const base = { kind: "installment", month: "2026-12", amount: 100, installments: 3 } as const;
    await createExpense({ ...base, name: "Acaba", currentNumber: 3 });
    await createExpense({ ...base, name: "Segue", currentNumber: 2 });
    const continuing = getContinuingInstallments(summarizeMonth(readAllExpenses(), "2026-12"));
    expect(continuing.map((item) => item.expense.name)).toEqual(["Segue"]);
  });

  // Cadastrada em andamento: em nov/26 está na parcela 3 de 5.
  beforeEach(() =>
    createExpense({
      kind: "installment",
      month: "2026-11",
      name: "Geladeira",
      amount: 33.33,
      installments: 5,
      currentNumber: 3,
    })
  );

  it("posiciona as parcelas pela parcela atual", () => {
    expect(only().startMonth).toBe("2026-09");
    expect(summarizeMonth(readAllExpenses(), "2026-11").installments[0].installmentNumber).toBe(3);
    expect([totalIn("2026-08"), totalIn("2027-01"), totalIn("2027-02")]).toEqual([0, 33.33, 0]);
  });

  it("soma o que falta de hoje em diante, sem as pagas", async () => {
    expect(getOpenInstallmentsTotal(readAllExpenses(), "2026-11")).toBe(99.99);
    await setPaid(only().id, "2026-11", true);
    expect(getOpenInstallmentsTotal(readAllExpenses(), "2026-11")).toBe(66.66);
  });

  it("marca a última parcela na previsão", () => {
    const forecast = getForecast(readAllExpenses(), "2026-11", 4);
    expect(forecast.map((item) => item.ending.length)).toEqual([0, 0, 1, 0]);
  });

  it("calcula o próximo alívio e quando as parcelas acabam", async () => {
    await createExpense({
      kind: "installment",
      month: "2026-11",
      name: "Sofá",
      amount: 200,
      installments: 10,
      currentNumber: 1,
    });
    expect(getInsights(readAllExpenses(), "2026-11")).toMatchObject({
      openCount: 2,
      nextRelief: { month: "2027-02", amount: 33.33, names: ["Geladeira"] },
      freeFrom: "2027-09",
    });
  });

  it("desenha a linha do tempo dentro da janela", () => {
    expect(getTimeline(readAllExpenses(), "2026-11", 12)[0]).toMatchObject({
      startIndex: 0,
      endIndex: 2,
      remaining: 3,
      continues: false,
    });
    expect(getTimeline(readAllExpenses(), "2026-11", 2)[0]).toMatchObject({ endIndex: 1, continues: true });
  });

  it("quitar antes encurta a compra", async () => {
    await stopExpense(only().id, "2026-12");
    expect([totalIn("2026-11"), totalIn("2026-12")]).toEqual([33.33, 0]);
    expect(getInsights(readAllExpenses(), "2026-11").freeFrom).toBe("2026-12");
  });
});

describe("dados e gráficos", () => {
  it("o backup exportado pode ser importado de volta", async () => {
    await createExpense({ kind: "fixed", month: "2026-11", name: "Luz", amount: 90 });
    const text = JSON.stringify(createBackup());
    await resetData();
    expect(await restoreBackup(text)).toEqual({});
    expect(totalIn("2026-11")).toBe(90);
    expect((await restoreBackup('{"app":"rumo","version":2}')).error).toBeDefined();
  });

  it("agrupa o que passa do limite de barras", async () => {
    for (let amount = 1; amount <= 9; amount++) {
      await createExpense({ kind: "fixed", month: "2026-11", name: `Gasto ${amount}`, amount });
    }
    const items = getBreakdown(summarizeMonth(readAllExpenses(), "2026-11"), 4);
    expect(items.map((item) => item.amount)).toEqual([9, 8, 7, 21]);
    expect(items.at(-1)?.name).toBe("Outros 6 gastos");
  });

  it("escolhe um eixo com passos redondos", () => {
    expect(getAxisScale(3482)).toEqual({ max: 4000, ticks: [0, 1000, 2000, 3000, 4000] });
    expect(getAxisScale(0).max).toBeGreaterThan(0);
  });
});

describe("ciclo do salário (26 a 25)", () => {
  it("o salário de um mês vai do dia 26 anterior ao dia 25, inclusive na virada do ano", () => {
    expect(getPayCycle("2026-12")).toEqual({ month: "2026-12", start: "2026-11-26", end: "2026-12-25" });
    expect(getPayCycle("2027-01")).toMatchObject({ start: "2026-12-26", end: "2027-01-25" });
    expect([getPayMonth("2026-11-25"), getPayMonth("2026-11-26"), getPayMonth("2026-12-31")]).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
    ]);
  });
});

describe("gastos avulsos", () => {
  const create = () => createExpense({ kind: "single", month: "2026-11", name: "Remédio", amount: 89.9 });

  it("conta só no mês em que foi lançado", async () => {
    await create();
    expect(["2026-10", "2026-11", "2026-12"].map(totalIn)).toEqual([0, 89.9, 0]);
  });

  it("entra separado no resumo do mês e soma no total", async () => {
    await createExpense({ kind: "fixed", month: "2026-11", name: "Aluguel", amount: 1500 });
    await create();
    const summary = summarizeMonth(readAllExpenses(), "2026-11");
    expect(summary).toMatchObject({ fixedTotal: 1500, installmentTotal: 0, singleTotal: 89.9, total: 1589.9 });
    expect(summary.singles.map((item) => item.expense.name)).toEqual(["Remédio"]);
    expect(getBreakdown(summary).map((item) => item.kind)).toEqual(["fixed", "single"]);
  });

  it("pode ser editado, pago, removido e restaurado", async () => {
    await create();
    await editExpense(only().id, { kind: "single", month: "2026-11", name: "Farmácia", amount: 50 });
    await setPaid(only().id, "2026-11", true);
    expect(summarizeMonth(readAllExpenses(), "2026-11")).toMatchObject({ total: 50, paidTotal: 50 });
    const snapshot = await stopExpense(only().id, "2026-11");
    expect(totalIn("2026-11")).toBe(0);
    await undoRemoval(snapshot);
    expect(totalIn("2026-11")).toBe(50);
  });

  it("vai junto no backup", async () => {
    await create();
    const text = JSON.stringify(createBackup());
    await resetData();
    expect(await restoreBackup(text)).toEqual({});
    expect(only()).toMatchObject({ kind: "single", amount: 89.9 });
  });
});

describe("campo de horas", () => {
  it("entende horas cheias, com minutos e decimais", () => {
    const inputs = ["", "4", "12", "4:30", "4h30", "4h", "430", "1015", "045", "4,5", "4.25"];
    expect(inputs.map(parseHoursInput)).toEqual([0, 240, 720, 270, 270, 240, 270, 615, 45, 270, 255]);
  });

  it("recusa o que não é um horário", () => {
    expect(["abc", "4:75", "475", "4:3", "-1", "12345"].map(parseHoursInput)).toEqual(Array(6).fill(null));
  });

  it("escreve a duração", () => {
    expect([0, 45, 480, 450, 485].map(formatHours)).toEqual(["0h", "0h45", "8h", "7h30", "8h05"]);
  });
});

describe("contas pagas no dia 10 do mês seguinte", () => {
  it("o mês atual é o do calendário, inclusive na virada do ano", () => {
    expect(["2026-11-28", "2026-12-01", "2026-12-10", "2026-12-11"].map(currentMonthKey)).toEqual([
      "2026-11",
      "2026-12",
      "2026-12",
      "2026-12",
    ]);
    expect([currentMonthKey("2027-01-01"), currentMonthKey("2027-01-31")]).toEqual(["2027-01", "2027-01"]);
    expect([getDueDate("2026-11"), getDueDate("2026-12")]).toEqual(["2026-12-10", "2027-01-10"]);
  });

  it("um mês que já passou, sem lançamentos, não tem salário conhecido", () => {
    const balanceOn = (today: string) =>
      getBalance(readIncome(), summarizeMonth(readAllExpenses(), "2026-11"), today).income;
    expect(balanceOn("2026-11-30")).toBe(21 * 192);
    expect(balanceOn("2026-12-01")).toBeNull();
  });
});

describe("salário previsto", () => {
  // Hoje: sábado, 28/11. O ciclo em andamento é o de dezembro, com 21 dias úteis (25/12 é feriado).
  const TODAY = "2026-11-28";
  /** Lança as horas que, a R$ 24, rendem `amount`. */
  const earn = (date: string, amount: number) => setDailyHours({ date, morning: amount * 2.5, afternoon: 0 }, TODAY);
  const december = () => getCycleEarnings(readIncome(), "2026-12", TODAY);
  const balanceOf = (month: string, today = TODAY) =>
    getBalance(readIncome(), summarizeMonth(readAllExpenses(), month), today);

  beforeEach(() => createExpense({ kind: "fixed", month: "2026-11", name: "Aluguel", amount: 1500 }));

  it("sem nenhum lançamento são 8 horas a R$ 24 em cada dia útil", () => {
    expect(december()).toMatchObject({ forecast: 21 * 192, plan: 21 * 192, total: 0 });
    expect(getCycleEarnings(readIncome(), "2026-11", TODAY).forecast).toBe(21 * 192);
    expect(december().days).toHaveLength(30);
  });

  it("um dia que rende mais aumenta o previsto e um que rende menos diminui", async () => {
    await earn("2026-11-26", 240);
    expect(december().forecast).toBe(4032 + 48);
    await earn("2026-11-27", 150);
    expect(december().forecast).toBe(4032 + 48 - 42);
    expect(december()).toMatchObject({ total: 390, workedDays: 2, average: 195, plan: 4032 });
  });

  it("dia útil marcado como não trabalhado tira o valor do dia", async () => {
    await earn("2026-11-27", 0);
    expect(december()).toMatchObject({ forecast: 4032 - 192, workedDays: 0 });
  });

  it("fim de semana lançado entra como extra", async () => {
    await earn("2026-11-28", 100);
    expect(december().forecast).toBe(4032 + 100);
  });

  it("apagar o lançamento volta o dia para o previsto", async () => {
    await earn("2026-11-27", 300);
    expect(await removeDailyEarning("2026-11-27")).toEqual({ amount: 300, hours: { morning: 750, afternoon: 0 } });
    expect(december().forecast).toBe(4032);
    expect(readIncome().hours).toEqual({});
  });

  it("calcula o dia somando as horas da manhã e da tarde", async () => {
    await setDailyHours({ date: "2026-11-27", morning: 4 * 60, afternoon: 3 * 60 + 20 }, TODAY);
    expect(readIncome().daily["2026-11-27"]).toBe(176);
    expect(december().days[1].hours).toEqual({ morning: 240, afternoon: 200 });
  });

  it("desfazer devolve o dia como estava, mesmo depois de mudar o valor da hora", async () => {
    await earn("2026-11-27", 192);
    const previous = await removeDailyEarning("2026-11-27");
    await setWorkSettings({ hourlyRate: 30, hoursPerDay: 8 });
    if (previous) await restoreDailyEarning("2026-11-27", previous);
    expect(readIncome().daily["2026-11-27"]).toBe(192);
    expect(readIncome().hours["2026-11-27"]).toEqual({ morning: 480, afternoon: 0 });
  });

  it("conta os dias úteis passados sem lançamento", async () => {
    expect(december().pendingDays).toBe(2);
    await earn("2026-11-26", 192);
    expect(december().pendingDays).toBe(1);
  });

  it("o acumulado soma o lançado e a projeção chega ao previsto", async () => {
    await earn("2026-11-26", 200);
    const { days } = december();
    expect([days[0].accumulated, days[1].accumulated]).toEqual([200, 200]);
    expect([days[0].projected, days[1].projected, days[2].projected]).toEqual([200, 392, 392]);
    expect(days.at(-1)?.projected).toBe(december().forecast);
  });

  it("dia depois do 25 não entra no salário daquele mês", async () => {
    await earn("2026-11-26", 500);
    expect(balanceOf("2026-11").earned).toBeNull();
    expect(balanceOf("2026-12").earned).toBe(500);
  });

  it("compara o previsto do ciclo com os gastos do mês", async () => {
    expect(balanceOf("2026-12")).toMatchObject({ income: 4032, balance: 4032 - 1500 });
    await earn("2026-11-26", 92);
    expect(balanceOf("2026-12").balance).toBe(3932 - 1500);
  });

  it("mês passado sem nenhum lançamento fica sem salário", async () => {
    const october = () => getCycleEarnings(readIncome(), "2026-10", TODAY);
    expect(balanceOf("2026-10")).toMatchObject({ income: null, balance: null });
    expect(october().isUnknown).toBe(true);
    await earn("2026-10-20", 192);
    expect(balanceOf("2026-10").income).not.toBeNull();
    expect(october().isUnknown).toBe(false);
  });

  it("mudar o valor da hora recalcula só os dias sem lançamento", async () => {
    await earn("2026-11-26", 200);
    await setWorkSettings({ hourlyRate: 30, hoursPerDay: 8 });
    expect(december().forecast).toBe(200 + 20 * 240);
  });

  it("não aceita dia futuro, data inexistente, horas negativas nem mais de 24h", async () => {
    await expect(earn("2026-11-29", 100)).rejects.toThrow();
    const send = async (date: string, morning: number, today = TODAY) =>
      (await setDailyHoursAction({ date, morning, afternoon: 13 * 60 }, today)).error;
    expect(await send("2026-11-31", 60, "2026-12-05")).toBeDefined();
    expect(await send("2026-11-27", -1)).toBeDefined();
    expect(await send("2026-11-27", 12 * 60)).toBeDefined();
    expect(readIncome().daily).toEqual({});
  });

  it("diz quantos dias faltam e em que dia os gastos foram cobertos", async () => {
    await earn("2026-11-26", 300);
    expect(getEarningsGoal(december(), 500)).toEqual({ remaining: 200, daysNeeded: 1, coveredOn: null });
    await earn("2026-11-27", 250);
    expect(getEarningsGoal(december(), 500)).toEqual({ remaining: 0, daysNeeded: null, coveredOn: "2026-11-27" });
  });

  it("aponta os meses em que o previsto não cobre", async () => {
    await createExpense({ kind: "installment", month: "2026-12", name: "TV", amount: 3000, installments: 2, currentNumber: 1 });
    const balances = getBalances(readIncome(), getForecast(readAllExpenses(), "2026-11", 4), TODAY);
    expect(getShortMonths(balances).map((item) => item.month)).toEqual(["2026-12", "2027-01"]);
  });

  it("vai junto no backup", async () => {
    await earn("2026-11-26", 240);
    await setWorkSettings({ hourlyRate: 25, hoursPerDay: 6 });
    const text = JSON.stringify(createBackup());
    await resetData();
    expect(await restoreBackup(text)).toEqual({});
    expect(readIncome()).toEqual({
      hourlyRate: 25,
      hoursPerDay: 6,
      daily: { "2026-11-26": 240 },
      hours: { "2026-11-26": { morning: 600, afternoon: 0 } },
    });
  });

  it("lê do banco os dias antigos, lançados em valor e sem horas", () => {
    const days = [{ day: "2026-11-26", amount: 210, morning_minutes: null, afternoon_minutes: null }];
    expect(toIncome(null, days)).toEqual({ hourlyRate: 24, hoursPerDay: 8, daily: { "2026-11-26": 210 }, hours: {} });
  });

});

describe("ordem da lista de contas", () => {
  const occurrence = (id: string, amount: number, paid: boolean): Occurrence => ({
    expense: {
      id,
      name: id,
      kind: "single",
      amount,
      startMonth: "2026-12",
      endMonth: null,
      paidMonths: paid ? ["2026-12"] : [],
      createdAt: "",
      updatedAt: "",
      deletedAt: null,
    },
    month: "2026-12",
    amount,
    paid,
    installmentNumber: null,
  });
  const list = [occurrence("a", 50, true), occurrence("b", 2000, false), occurrence("c", 110, false)];
  const ids = (items: Occurrence[]) => items.map((item) => item.expense.id);

  it("ordena pelo valor sem alterar a lista original", () => {
    expect(ids(sortByAmount(list, "desc"))).toEqual(["b", "c", "a"]);
    expect(ids(sortByAmount(list, "asc"))).toEqual(["a", "c", "b"]);
    expect(ids(list)).toEqual(["a", "b", "c"]);
  });

  it("ordena as compras parceladas por término, maior parcela ou parcelas que faltam", () => {
    const row = (id: string, amount: number, remaining: number): TimelineRow => ({
      id,
      name: id,
      amount,
      startIndex: 0,
      endIndex: remaining - 1,
      continues: false,
      lastMonth: "2027-01",
      remaining,
      installments: 12,
    });
    const rows = [row("x", 100, 2), row("y", 300, 5), row("z", 200, 9)];
    const names = (items: TimelineRow[]) => items.map((item) => item.id);
    expect(names(sortTimeline(rows, "end"))).toEqual(["x", "y", "z"]);
    expect(names(sortTimeline(rows, "amount"))).toEqual(["y", "z", "x"]);
    expect(names(sortTimeline(rows, "remaining"))).toEqual(["z", "y", "x"]);
    expect(names(rows)).toEqual(["x", "y", "z"]);
  });
});

describe("averageSingleTotal", () => {
  const single = (id: string, startMonth: string, amount: number): Expense => ({
    id,
    name: id,
    kind: "single",
    amount,
    startMonth,
    endMonth: null,
    paidMonths: [],
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    deletedAt: null,
  });

  it("divide pelos 6 meses até o mês, contando os sem avulso como zero", () => {
    const expenses = [single("a", "2026-12", 300), single("b", "2026-09", 600), single("old", "2026-05", 9000)];

    expect(averageSingleTotal(expenses, "2026-12")).toBe(150);
  });

  it("sem avulsos a média é zero", () => {
    expect(averageSingleTotal([], "2026-12")).toBe(0);
  });
});
