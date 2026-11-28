import { monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";

interface ForecastTableProps {
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
}

// O cabeçalho fica no topo da rolagem. A linha de baixo vai nas células: a da `tr` não acompanharia.
const stickyHead = "bg-surface shadow-[inset_0_-1px_0_var(--line)] lg:sticky lg:top-0";
const headCell = cn("eyebrow py-2.5 pl-3 text-right tracking-[0.06em]", stickyHead);
// Em card estreito ficam só mês, total e sobra; as outras colunas entram quando há espaço.
const wideHead = "hidden @lg:table-cell";
const wideCell = "hidden pl-3 text-right text-muted @lg:table-cell";

/** Os mesmos números dos gráficos, para ler e comparar com exatidão. */
export function ForecastTable({ forecast, balances }: ForecastTableProps) {
  // A coluna só existe quando há avulsos na janela, e pede um card um pouco mais largo.
  const hasSingles = forecast.some((item) => item.singleTotal > 0);
  const cumulative = chartService.getCumulative(balances);

  return (
    // Nas duas colunas, 24 linhas esticariam esta e abririam um vazio na outra; no celular a página rola inteira.
    <div className="@container lg:max-h-[30rem] lg:overflow-y-auto" role="region" aria-label="Tabela dos meses" tabIndex={0}>
      <table className="w-full text-[13px]">
        <thead>
          <tr>
            <th className={cn("eyebrow py-2.5 pl-2 text-left tracking-[0.06em]", stickyHead)}>Mês</th>
            <th className={cn(headCell, wideHead)}>Fixos</th>
            <th className={cn(headCell, wideHead)}>Parcelas</th>
            {hasSingles && <th className={cn(headCell, "hidden @3xl:table-cell")}>Avulsos</th>}
            <th className={headCell}>Gastos</th>
            <th className={cn(headCell, wideHead)}>Renda</th>
            <th className={cn(headCell, "pr-2 @xl:pr-0")}>Sobra</th>
            <th className={cn(headCell, "hidden pr-2 @xl:table-cell")}>Acumulado</th>
          </tr>
        </thead>
        <tbody>
          {forecast.map((item, index) => {
            const { income, balance } = balances[index] ?? { income: null, balance: null };
            const ending = item.ending.map((occurrence) => occurrence.expense.name).join(", ");
            return (
              <tr
                key={item.month}
                // A primeira linha é o mês escolhido no topo.
                className={cn("border-b border-line last:border-b-0", index === 0 && "bg-sunken")}
              >
                <th scope="row" className="py-3 pl-2 text-left font-medium whitespace-nowrap text-ink">
                  {monthShortLabel(item.month)}
                  {ending && (
                    <span className="block max-w-28 truncate text-[11.5px] font-normal text-faint" title={ending}>
                      acaba: {ending}
                    </span>
                  )}
                </th>
                <td className={wideCell}>{formatCurrencyBRL(item.fixedTotal)}</td>
                <td className={wideCell}>{formatCurrencyBRL(item.installmentTotal)}</td>
                {hasSingles && (
                  <td className="hidden pl-3 text-right text-muted @3xl:table-cell">
                    {formatCurrencyBRL(item.singleTotal)}
                  </td>
                )}
                <td className="money pl-3 text-right font-semibold text-ink">{formatCurrencyBRL(item.total)}</td>
                <td className={wideCell}>{income === null ? "—" : formatCurrencyBRL(income)}</td>
                <td
                  className={cn(
                    "money pr-2 pl-3 text-right font-semibold @xl:pr-0",
                    balance === null ? "text-muted" : balance >= 0 ? "text-good" : "text-bad"
                  )}
                >
                  {balance === null ? "—" : formatCurrencyBRL(balance)}
                </td>
                <td className="hidden pr-2 pl-3 text-right text-muted @xl:table-cell">
                  {formatCurrencyBRL(cumulative[index]?.accumulated ?? 0)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
