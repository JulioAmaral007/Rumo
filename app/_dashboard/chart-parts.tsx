/** Peças que os gráficos dividem, para ficarem alinhados e com o mesmo comportamento. */
import { ArrowRight, TriangleAlert } from "lucide-react";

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
          className="absolute right-1.5 translate-y-1/2 whitespace-nowrap text-[10px] tabular-nums text-muted"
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

/** "Abrir mês" do painel de leitura. Fica invisível (sem sumir, para nada pular) no mês já aberto. */
export function OpenMonthButton({ hidden, onClick }: { hidden: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "relative flex h-6 flex-none cursor-pointer items-center gap-1 rounded-md px-2 text-[12px] font-semibold text-accent after:absolute after:-inset-2 hover:bg-accent/10",
        hidden && "invisible"
      )}
    >
      Abrir mês <ArrowRight className="h-3.5 w-3.5" />
    </button>
  );
}

interface MonthAxisProps {
  months: MonthKey[];
  selectedMonth: MonthKey;
  /** Meses que ganham um alerta (a renda não cobre). */
  warnings?: ReadonlySet<MonthKey>;
}

export function MonthAxis({ months, selectedMonth, warnings }: MonthAxisProps) {
  // Com muitos meses, um rótulo a cada três.
  const every = months.length > 12 ? 3 : 1;

  return (
    <div className="mt-1 flex" aria-hidden>
      <div className="w-(--chart-gutter) flex-none" />
      <div className="grid min-w-0 flex-1" style={monthColumns(months.length)}>
        {months.map((month, index) => {
          const { year, monthIndex } = parseMonthKey(month);
          const labelled = index % every === 0;
          return (
            <span
              key={month}
              className={cn(
                "flex min-w-0 flex-col items-center whitespace-nowrap text-[10px] leading-tight sm:text-[11px]",
                month === selectedMonth ? "font-bold text-ink" : "text-muted"
              )}
            >
              <span className="h-3.5">{labelled ? monthName(month).slice(0, 3) : ""}</span>
              {/* O ano aparece no começo e a cada virada. */}
              <span className="h-3 text-[9.5px] font-normal text-muted">
                {index === 0 || monthIndex === 0 ? year : ""}
              </span>
              {warnings?.has(month) && <TriangleAlert className="h-3 w-3 text-bad" />}
            </span>
          );
        })}
      </div>
    </div>
  );
}
