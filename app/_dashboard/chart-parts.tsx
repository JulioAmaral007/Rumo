/** Peças que os gráficos dividem, para ficarem alinhados e com o mesmo comportamento. */
import { TriangleAlert } from "lucide-react";

import { monthName, parseMonthKey } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

export const wholeCurrency = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
  maximumFractionDigits: 0,
});

const axisNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** Marcas do eixo, curtas para caber no celular: sem "R$" e com "mil". */
export function formatTick(value: number): string {
  return Math.abs(value) >= 1000 ? `${axisNumber.format(value / 1000)} mil` : axisNumber.format(value);
}

const shortNumber = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const shortThousands = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** O valor que cabe sobre uma coluna: "850" ou "3,4 mil". */
export function formatShort(value: number): string {
  return Math.abs(value) >= 1000 ? `${shortThousands.format(value / 1000)} mil` : shortNumber.format(value);
}

export function monthColumns(count: number): React.CSSProperties {
  return { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` };
}

/** Linhas de grade e os números do eixo, à esquerda da área do gráfico. */
export function AxisTicks({ ticks, toPercent }: { ticks: number[]; toPercent: (value: number) => number }) {
  return (
    <div className="relative w-(--chart-gutter) flex-none" aria-hidden>
      {ticks.map((tick) => (
        <span
          key={tick}
          className="absolute right-2 translate-y-1/2 whitespace-nowrap text-[11px] text-faint sm:text-[12px]"
          style={{ bottom: `${toPercent(tick)}%` }}
        >
          {formatTick(tick)}
        </span>
      ))}
    </div>
  );
}

export function GridLines({ ticks, toPercent }: { ticks: number[]; toPercent: (value: number) => number }) {
  return ticks.map((tick) => (
    <span
      key={tick}
      aria-hidden
      className={cn("absolute inset-x-0 h-px", tick === 0 ? "bg-ink/30" : "bg-line")}
      style={{ bottom: `${toPercent(tick)}%` }}
    />
  ));
}

interface MonthAxisProps {
  months: MonthKey[];
  selectedMonth: MonthKey;
  /** Meses que ganham um alerta (a renda não cobre). */
  warnings?: ReadonlySet<MonthKey>;
}

/**
 * Onde o ano aparece: no começo e no primeiro mês nomeado de cada ano seguinte que fique a `gap` colunas do
 * anterior. Assim os números não se encostam e nunca caem embaixo de um mês sem nome.
 */
function getYearColumns(months: MonthKey[], every: number, gap: number): ReadonlySet<number> {
  const columns = new Set<number>();
  let last: { index: number; year: number } | null = null;
  months.forEach((month, index) => {
    const { year } = parseMonthKey(month);
    if (index % every !== 0 || (last && (year === last.year || index - last.index < gap))) return;
    columns.add(index);
    last = { index, year };
  });
  return columns;
}

export function MonthAxis({ months, selectedMonth, warnings }: MonthAxisProps) {
  // Com muitos meses, um rótulo a cada três.
  const every = months.length > 12 ? 3 : 1;
  // Com um ano num card estreito os nomes se encostam: fica um mês sim, um não.
  const isCrowded = months.length > 9 && months.length <= 12;
  const yearColumns = getYearColumns(months, every, isCrowded ? 2 : every);
  // O mês escolhido nunca cede o nome: quando é o último, a alternância começa dele.
  const parity = months.indexOf(selectedMonth) === months.length - 1 ? (months.length - 1) % 2 : 0;

  return (
    <div className="mt-2 flex" aria-hidden>
      <div className="w-(--chart-gutter) flex-none" />
      <div className="@container min-w-0 flex-1">
        <div className="grid" style={monthColumns(months.length)}>
          {months.map((month, index) => {
            const { year } = parseMonthKey(month);
            const labelled = index % every === 0;
            const hasYear = yearColumns.has(index);
            // No card estreito, quem leva o ano mantém o nome, e os vizinhos cedem o lugar.
            const yieldsName =
              !hasYear && (index % 2 !== parity || yearColumns.has(index - 1) || yearColumns.has(index + 1));
            return (
              <span
                key={month}
                className={cn(
                  "flex min-w-0 flex-col items-center whitespace-nowrap text-[11px] leading-tight sm:text-[12.5px]",
                  month === selectedMonth ? "font-bold text-ink" : "text-muted"
                )}
              >
                <span className={cn("h-3.5", isCrowded && yieldsName && "@max-[17.5rem]:invisible")}>
                  {labelled ? monthName(month).slice(0, 3) : ""}
                </span>
                <span className="h-3.5 text-[10px] font-normal text-faint sm:text-[11px]">
                  {hasYear ? year : ""}
                </span>
                {warnings?.has(month) && <TriangleAlert className="h-3 w-3 text-bad" />}
              </span>
            );
          })}
        </div>
      </div>
    </div>
  );
}
