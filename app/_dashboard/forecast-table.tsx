import { monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

interface ForecastTableProps {
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
  selectedMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
}

// Em card estreito ficam só mês, total e sobra; as outras colunas entram quando há espaço.
const wideCell = "hidden pl-3 text-right tabular-nums text-muted @lg:table-cell";

/** Os mesmos números dos gráficos, para ler e comparar com exatidão. */
export function ForecastTable({ forecast, balances, selectedMonth, onSelectMonth }: ForecastTableProps) {
  // A coluna só existe quando há avulsos na janela, e pede um card um pouco mais largo.
  const hasSingles = forecast.some((item) => item.singleTotal > 0);

  return (
    <div className="@container">
      <table className="w-full text-[12.5px]">
        <thead>
          <tr className="border-b border-line text-left text-[11.5px] text-muted">
            <th className="py-1.5 font-medium">Mês</th>
            <th className="hidden py-1.5 pl-3 text-right font-medium @lg:table-cell">Fixos</th>
            <th className="hidden py-1.5 pl-3 text-right font-medium @lg:table-cell">Parcelas</th>
            {hasSingles && <th className="hidden py-1.5 pl-3 text-right font-medium @2xl:table-cell">Avulsos</th>}
            <th className="py-1.5 pl-3 text-right font-medium">Total</th>
            <th className="hidden py-1.5 pl-3 text-right font-medium @lg:table-cell">Renda</th>
            <th className="py-1.5 pl-3 text-right font-medium">Sobra</th>
            <th className="hidden py-1.5 pl-5 font-medium @3xl:table-cell">Última parcela de</th>
          </tr>
        </thead>
        <tbody>
          {forecast.map((item, index) => {
            const { income, balance } = balances[index] ?? { income: null, balance: null };
            return (
              <tr
                key={item.month}
                className={cn("border-b border-line/70 last:border-b-0", item.month === selectedMonth && "bg-sunken")}
              >
                <th scope="row" className="text-left font-semibold">
                  <button
                    type="button"
                    onClick={() => onSelectMonth(item.month)}
                    className="cursor-pointer py-2 pr-2 text-ink hover:text-accent"
                  >
                    {monthShortLabel(item.month)}
                  </button>
                </th>
                <td className={wideCell}>{formatCurrencyBRL(item.fixedTotal)}</td>
                <td className={wideCell}>{formatCurrencyBRL(item.installmentTotal)}</td>
                {hasSingles && (
                  <td className="hidden pl-3 text-right tabular-nums text-muted @2xl:table-cell">
                    {formatCurrencyBRL(item.singleTotal)}
                  </td>
                )}
                <td className="money pl-3 text-right font-bold text-ink">{formatCurrencyBRL(item.total)}</td>
                <td className={wideCell}>{income === null ? "—" : formatCurrencyBRL(income)}</td>
                <td
                  className={cn(
                    "money pl-3 text-right font-bold",
                    balance === null ? "text-muted" : balance >= 0 ? "text-good" : "text-bad"
                  )}
                >
                  {balance === null ? "—" : formatCurrencyBRL(balance)}
                </td>
                <td className="hidden max-w-40 truncate pl-5 text-muted @3xl:table-cell">
                  {item.ending.map((occurrence) => occurrence.expense.name).join(", ") || "—"}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
