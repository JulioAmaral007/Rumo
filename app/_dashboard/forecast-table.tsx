import { monthShortLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";

interface ForecastTableProps {
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
}

// Sem "R$" em cada célula (a nota embaixo diz a moeda): com ele as colunas não cabem na metade da linha.
const amount = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// O cabeçalho fica no topo da rolagem. A linha de baixo vai nas células: a da `tr` não acompanharia.
const stickyHead = "bg-surface shadow-[inset_0_-1px_0_var(--line)] lg:sticky lg:top-0";
const headCell = cn("eyebrow py-2.5 pl-2.5 text-right tracking-[0.06em]", stickyHead);
// Em card estreito ficam só mês, gastos e sobra; as outras colunas entram quando há espaço.
const wideHead = "hidden @lg:table-cell";
const wideCell = "hidden pl-2.5 text-right text-muted @lg:table-cell";

/** Os mesmos números do gráfico, para ler e comparar com exatidão. */
export function ForecastTable({ forecast, balances }: ForecastTableProps) {
  // A coluna só existe quando há avulsos na janela, e pede um card mais largo.
  const hasSingles = forecast.some((item) => item.singleTotal > 0);
  const cumulative = chartService.getCumulative(balances);

  return (
    <div className="@container flex flex-1 flex-col">
      {/* A partir de 1024px a tabela não estica o card: ocupa o espaço que há e rola. Abaixo, entra toda na página. */}
      <div className="lg:relative lg:min-h-[30rem] lg:flex-1">
        <div
          className="scroll-pill lg:absolute lg:inset-0 lg:-mr-3 lg:overflow-y-auto lg:pr-3"
          role="region"
          aria-label="Tabela dos meses"
          tabIndex={0}
        >
          <table className="money w-full text-[13px]">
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
                        <span className="block max-w-20 truncate text-[11.5px] font-normal text-faint" title={ending}>
                          acaba: {ending}
                        </span>
                      )}
                    </th>
                    <td className={wideCell}>{amount.format(item.fixedTotal)}</td>
                    <td className={wideCell}>{amount.format(item.installmentTotal)}</td>
                    {hasSingles && (
                      <td className="hidden pl-2.5 text-right text-muted @3xl:table-cell">
                        {amount.format(item.singleTotal)}
                      </td>
                    )}
                    <td className="pl-2.5 text-right font-semibold text-ink">{amount.format(item.total)}</td>
                    <td className={wideCell}>{income === null ? "—" : amount.format(income)}</td>
                    <td
                      className={cn(
                        "pr-2 pl-2.5 text-right font-semibold @xl:pr-0",
                        balance === null ? "text-muted" : balance >= 0 ? "text-good" : "text-bad"
                      )}
                    >
                      {balance === null ? "—" : amount.format(balance)}
                    </td>
                    <td className="hidden pr-2 pl-2.5 text-right text-muted @xl:table-cell">
                      {amount.format(cumulative[index]?.accumulated ?? 0)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="mt-3 text-[12px] text-muted">Valores em reais. Conta só o que está cadastrado.</p>
    </div>
  );
}
