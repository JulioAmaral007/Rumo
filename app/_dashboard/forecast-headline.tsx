import { CircleCheck, TriangleAlert } from "lucide-react";

import { monthLabel, monthName, monthShortLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { CoverageSummary, CumulativeMonth, MonthBalance } from "@/types/income";

interface ForecastHeadlineProps {
  /** O acumulado até o mês na leitura: o apontado ou, em repouso, o último. */
  until: CumulativeMonth;
  coverage: CoverageSummary;
  /** Quantos meses a janela tem, com ou sem salário. */
  count: number;
  /** O mês apontado no gráfico; `null` em repouso. */
  pointed: { item: ForecastMonth; balance: MonthBalance } | null;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** O veredito do período: a renda cobre todos os meses, e qual é o mais apertado. */
function Verdict({ coverage, count }: { coverage: CoverageSummary; count: number }) {
  const { months, shortMonths, tightest } = coverage;
  if (!tightest) return null;
  const covers = shortMonths.length === 0;
  const Icon = covers ? CircleCheck : TriangleAlert;
  const scope = `${months === 1 ? "o mês" : `os ${months} meses`}${months < count ? " com salário" : ""}`;
  // Passando de um ano, o nome do mês sozinho não diz qual é.
  const name = count > 12 ? monthShortLabel(tightest.month) : monthName(tightest.month);
  const value = tightest.balance ?? 0;

  return (
    <>
      <Icon className={cn("mt-0.5 h-[18px] w-[18px] flex-none", covers ? "text-good" : "text-bad")} aria-hidden />
      <span>
        <strong className="font-semibold">
          {covers ? `A renda cobre ${scope}.` : `A renda não cobre ${shortMonths.length} de ${months} meses.`}
        </strong>{" "}
        O mês mais apertado é {name}, {value >= 0 ? "com " : "faltando "}
        <span className="money whitespace-nowrap">{formatCurrencyBRL(Math.abs(value))}</span>
        {value >= 0 ? " de sobra." : "."}
      </span>
    </>
  );
}

/** Os números do mês sob o dedo. */
function MonthDetail({ item, balance }: { item: ForecastMonth; balance: MonthBalance }) {
  const { income, balance: result } = balance;
  const parts = [
    `fixos ${formatCurrencyBRL(item.fixedTotal)}`,
    `parcelas ${formatCurrencyBRL(item.installmentTotal)}`,
    item.singleTotal > 0 ? `avulsos ${formatCurrencyBRL(item.singleTotal)}` : null,
    item.ending.length > 0
      ? `última parcela de ${item.ending.map((occurrence) => occurrence.expense.name).join(", ")}`
      : null,
  ].filter((part): part is string => part !== null);

  return (
    <span>
      <strong className="font-semibold">{capitalize(monthLabel(item.month))}:</strong>{" "}
      {income === null || result === null
        ? `${formatCurrencyBRL(item.total)} em gastos, sem salário lançado.`
        : `renda ${formatCurrencyBRL(income)}, gastos ${formatCurrencyBRL(item.total)}, ${result >= 0 ? "sobram" : "faltam"} ${formatCurrencyBRL(Math.abs(result))}.`}
      <span className="block text-muted">{capitalize(parts.join(" · "))}</span>
    </span>
  );
}

/**
 * O que dá para juntar até o fim do período e, ao lado, o veredito. Arrastando pelo gráfico, o valor passa a ser o
 * acumulado até o mês apontado e o quadro mostra os números dele.
 */
export function ForecastHeadline({ until, coverage, count, pointed }: ForecastHeadlineProps) {
  const isPositive = until.accumulated >= 0;
  const covers = coverage.shortMonths.length === 0;
  // Os dois textos ocupam a mesma célula: o quadro não muda de altura (e o gráfico não pula) enquanto o dedo passa.
  const box = "col-start-1 row-start-1 flex items-start gap-2.5 rounded-[14px] px-4 py-3 text-[14px] leading-snug text-ink";

  return (
    <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-[14px] text-muted">
          Até {monthShortLabel(until.month)}, {isPositive ? "dá pra juntar" : "vai faltar"}
        </p>
        <p
          className={cn(
            "display money text-[clamp(32px,3.4vw,40px)] leading-none tracking-[-0.035em]",
            isPositive ? "text-ink" : "text-bad"
          )}
        >
          {formatCurrencyBRL(Math.abs(until.accumulated))}
        </p>
      </div>

      <div className="grid min-w-0 max-w-[31rem] flex-[1_1_18rem]">
        <p className={cn(box, covers ? "bg-lime-soft" : "bg-bad/10", pointed && "invisible")}>
          <Verdict coverage={coverage} count={count} />
        </p>
        {pointed && (
          <p className={cn(box, "bg-sunken")}>
            <MonthDetail item={pointed.item} balance={pointed.balance} />
          </p>
        )}
      </div>
    </div>
  );
}
