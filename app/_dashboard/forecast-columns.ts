import { monthName, monthShortLabel, parseMonthKey } from "@/lib/month";
import { capitalize, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

/** Um mês da previsão, do jeito que o desenho precisa. */
export interface ForecastColumn {
  month: MonthKey;
  /** O que sobra (ou falta, se negativo); `null` num mês passado sem salário lançado. */
  balance: number | null;
  installments: number;
  singles: number;
  /** O que acaba ali: "fim de Pichau", "livre de parcelas"; vazio se nada. */
  flag: string;
  /** O mês de menor sobra da janela. */
  isTightest: boolean;
  description: string;
}

const wholeReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });

export function longMonth(month: MonthKey): string {
  return `${capitalize(monthName(month))} de ${parseMonthKey(month).year}`;
}

function flagOf(item: ForecastMonth, freeFrom: MonthKey | null): string {
  if (item.month === freeFrom) return "livre de parcelas";
  if (item.ending.length === 0) return "";
  const [first, ...rest] = item.ending;
  return rest.length === 0 ? `fim de ${first.expense.name}` : `fim de ${item.ending.length} compras`;
}

function describe(item: ForecastMonth, balance: number | null): string {
  const singles = item.singleTotal > 0 ? `, ${formatCurrencyBRL(item.singleTotal)} avulsos` : "";
  const result =
    balance === null ? "" : balance >= 0 ? `. Sobram ${formatCurrencyBRL(balance)}` : `. Faltam ${formatCurrencyBRL(-balance)}`;
  const ending =
    item.ending.length > 0 ? `. Última parcela de ${item.ending.map((occurrence) => occurrence.expense.name).join(", ")}` : "";
  return `${longMonth(item.month)}: ${formatCurrencyBRL(item.fixedTotal)} fixos, ${formatCurrencyBRL(item.installmentTotal)} em parcelas${singles}${result}${ending}`;
}

export function getForecastColumns(
  forecast: ForecastMonth[],
  balances: MonthBalance[],
  freeFrom: MonthKey | null
): ForecastColumn[] {
  const known = balances.flatMap((item) => (item.balance === null ? [] : [item.balance]));
  // Só há o "mais apertado" quando os meses não são todos iguais.
  const lowest = known.length > 1 && Math.min(...known) < Math.max(...known) ? Math.min(...known) : null;

  return forecast.map((item, index) => {
    const balance = balances[index]?.balance ?? null;
    return {
      month: item.month,
      balance,
      installments: item.installmentTotal,
      singles: item.singleTotal,
      flag: flagOf(item, freeFrom),
      isTightest: lowest !== null && balance === lowest,
      description: describe(item, balance),
    };
  });
}

/**
 * O título e a frase de apoio: o quanto dá para juntar na janela e onde está o aperto. `reserved` é o que vai para a
 * reserva nesses meses: já saiu da sobra, mas também é dinheiro guardado.
 */
export function describeForecast(columns: ForecastColumn[], freeFrom: MonthKey | null, reserved: number) {
  const total = round2(columns.reduce((sum, column) => sum + (column.balance ?? 0), 0));
  const last = columns[columns.length - 1];
  const until = last ? monthShortLabel(last.month) : "";
  const title =
    total >= 0
      ? `Dá para juntar ${wholeReais.format(total)} até ${until}`
      : `Vão faltar ${wholeReais.format(-total)} até ${until}`;

  const tightest = columns.find((column) => column.isTightest);
  const parts: string[] = [];
  if (reserved > 0) parts.push(`Fora ${wholeReais.format(reserved)} que vão para a reserva.`);
  if (freeFrom) parts.push(`Em ${monthShortLabel(freeFrom)} você fica livre das parcelas.`);
  if (tightest) {
    const year = parseMonthKey(tightest.month).year === parseMonthKey(columns[0].month).year ? "" : ` de ${parseMonthKey(tightest.month).year}`;
    parts.push(`O mais apertado é ${monthName(tightest.month)}${year}.`);
  }
  return { title, subtitle: parts.join(" ") || "Conta só o que está cadastrado." };
}
