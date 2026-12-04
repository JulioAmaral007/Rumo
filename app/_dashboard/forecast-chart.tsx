"use client";

import { BigMoney } from "@/components/ui/big-money";
import { monthName, parseMonthKey } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { MonthAxis, formatShort, monthColumns } from "./chart-parts";
import { useScrub } from "./use-scrub";

interface ForecastChartProps {
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
}

function longLabel(month: MonthKey): string {
  const name = monthName(month);
  return `${name.charAt(0).toUpperCase()}${name.slice(1)} de ${parseMonthKey(month).year}`;
}

function ReadoutValue({ label, value, keyClassName }: { label: string; value: string; keyClassName: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className={cn("flex-none", keyClassName)} />
      <dt className="text-muted">{label}</dt>
      <dd className="money font-semibold text-ink">{value}</dd>
    </div>
  );
}

interface ReadoutProps {
  item: ForecastMonth;
  balance: MonthBalance | undefined;
  hasIncome: boolean;
  /** Algum mês da janela tem avulsos: a legenda fica fixa enquanto o dedo passa. */
  hasSingles: boolean;
  /** Algum mês passa da renda: só então há traço no gráfico, e a legenda o mostra. */
  hasShortfall: boolean;
}

/** O painel acima do gráfico: os números do mês apontado. Também é a legenda das cores. */
function Readout({ item, balance, hasIncome, hasSingles, hasShortfall }: ReadoutProps) {
  const income = balance?.income ?? null;
  const result = balance?.balance ?? null;
  const square = "h-2.5 w-2.5 rounded-[3px]";

  return (
    <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
      <div className="min-w-0">
        <p className="text-[13px] text-muted">{longLabel(item.month)}</p>
        <div className="flex flex-wrap items-baseline gap-x-3">
          <p className="display text-[36px] leading-tight text-ink">
            <BigMoney value={item.total} instant />
          </p>
          {result !== null && (
            <p className={cn("text-[14px] font-semibold", result >= 0 ? "text-good" : "text-bad")}>
              {result >= 0 ? "sobram" : "faltam"} {formatCurrencyBRL(Math.abs(result))}
            </p>
          )}
        </div>
      </div>
      <dl className="flex flex-wrap gap-x-5 gap-y-1.5 pb-1 text-[13px]">
        <ReadoutValue label="Fixos" value={formatCurrencyBRL(item.fixedTotal)} keyClassName={cn(square, "bg-accent")} />
        <ReadoutValue
          label="Parcelas"
          value={formatCurrencyBRL(item.installmentTotal)}
          keyClassName={cn(square, "bg-parcel")}
        />
        {hasSingles && (
          <ReadoutValue
            label="Avulsos"
            value={formatCurrencyBRL(item.singleTotal)}
            keyClassName={cn(square, "bg-single")}
          />
        )}
        {hasIncome && (
          <ReadoutValue
            label="Renda"
            value={income === null ? "—" : formatCurrencyBRL(income)}
            keyClassName={hasShortfall ? "h-[3px] w-4 rounded-full bg-ink" : "hidden"}
          />
        )}
      </dl>
      <p className="-mt-2 h-5 w-full truncate text-[13px] text-muted">
        {item.ending.length > 0
          ? `Última parcela de ${item.ending.map((occurrence) => occurrence.expense.name).join(", ")}`
          : "Nenhuma parcela termina neste mês"}
      </p>
    </div>
  );
}

/** O valor sobre a coluna só aparece quando as colunas têm largura para ele; senão, fica no painel. */
function labelVisibility(count: number): string {
  if (count <= 6) return "block";
  return count <= 12 ? "hidden @[33rem]:block" : "hidden";
}

interface ColumnProps {
  item: ForecastMonth;
  income: number | null;
  balance: number | null;
  /** O maior valor da janela: a coluna cheia. */
  max: number;
  labelClassName: string;
  dimmed: boolean;
  highlighted: boolean;
}

/**
 * A renda do mês numa coluna: fixos, parcelas e avulsos embaixo e a sobra por cima; o topo é a renda. Quando
 * os gastos passam dela, a coluna sobe além: um traço mais largo que ela marca onde a renda acaba, e o que
 * passa fica hachurado em âmbar.
 */
function Column({ item, income, balance, max, labelClassName, dimmed, highlighted }: ColumnProps) {
  const surplus = Math.max(balance ?? 0, 0);
  const toPercent = (value: number) => (value / max) * 100;
  const top = toPercent(Math.max(item.total, income ?? 0));
  const parts = [
    { key: "fixed", amount: item.fixedTotal, className: "bg-accent" },
    { key: "installments", amount: item.installmentTotal, className: "bg-parcel" },
    { key: "singles", amount: item.singleTotal, className: "bg-single" },
    { key: "surplus", amount: surplus, className: "bg-lime" },
  ].filter((part) => part.amount > 0);

  return (
    // A folga em cima guarda o lugar do valor da coluna mais alta.
    <span className="relative mt-6 block w-full flex-1">
      {balance !== null && (
        <span
          className={cn(
            "motion-size absolute inset-x-0 mb-1.5 whitespace-nowrap text-center text-[11.5px]",
            labelClassName,
            balance >= 0 ? "text-good" : "text-bad",
            highlighted ? "font-bold" : "font-medium"
          )}
          style={{ bottom: `${top}%` }}
        >
          {balance < 0 ? "−" : ""}
          {formatShort(Math.abs(balance))}
        </span>
      )}
      <span className={cn("absolute inset-x-0 bottom-0 mx-auto w-[64%] max-w-7 motion-size", dimmed && "opacity-55")} style={{ height: `${top}%` }}>
        <span className="flex h-full flex-col-reverse gap-0.5 overflow-hidden rounded-t-lg rounded-b-[3px]">
          {parts.map((part) => (
            <span key={part.key} className={cn("min-h-0 basis-0 motion-size", part.className)} style={{ flexGrow: part.amount }} />
          ))}
        </span>
      </span>
      {income !== null && income < item.total && (
        <>
          <span
            className={cn(
              "hatch-over absolute inset-x-0 mx-auto w-[64%] max-w-7 rounded-t-lg border-2 border-bad motion-size",
              dimmed && "opacity-55"
            )}
            style={{ bottom: `${toPercent(income)}%`, height: `${toPercent(item.total - income)}%` }}
          />
          <span
            // Sobra para os lados, para não parecer mais uma divisão da coluna.
            className="motion-size absolute inset-x-0 mx-auto h-[3px] w-[92%] max-w-10 translate-y-1/2 rounded-full bg-ink ring-1 ring-surface"
            style={{ bottom: `${toPercent(income)}%` }}
          />
        </>
      )}
    </span>
  );
}

/**
 * Quanto cada mês já tem comprometido contra a renda, a partir do mês escolhido no topo (a primeira
 * coluna). Arrastar o dedo (ou passar o mouse) mostra os números no painel; o gráfico não troca o mês.
 */
export function ForecastChart({ forecast, balances }: ForecastChartProps) {
  const count = forecast.length;
  const scrub = useScrub(count);
  const shownIndex = scrub.index ?? 0;
  const shown = forecast[shownIndex];
  const max = Math.max(1, ...forecast.map((item) => item.total), ...balances.map((item) => item.income ?? 0));
  const warnings = new Set(balances.filter((item) => (item.balance ?? 0) < 0).map((item) => item.month));
  const hasIncome = balances.some((item) => item.income !== null);
  const hasShortfall = warnings.size > 0;
  const hasSurplus = balances.some((item) => (item.balance ?? 0) > 0);

  return (
    <div className="@container flex flex-1 flex-col [--chart-gutter:0px]">
      {shown && (
        <Readout
          item={shown}
          balance={balances[shownIndex]}
          hasIncome={hasIncome}
          hasSingles={forecast.some((item) => item.singleTotal > 0)}
          hasShortfall={hasShortfall}
        />
      )}

      <div
        className="mt-4 grid min-h-60 flex-1 touch-pan-y select-none grid-rows-[minmax(0,1fr)]"
        style={monthColumns(count)}
        {...scrub.handlers}
      >
        {forecast.map((item, index) => {
          const { income, balance } = balances[index] ?? { income: null, balance: null };
          return (
            <button
              key={item.month}
              type="button"
              onFocus={(event) => event.target.matches(":focus-visible") && scrub.setIndex(index)}
              aria-current={index === 0 ? "date" : undefined}
              aria-label={`${longLabel(item.month)}: ${formatCurrencyBRL(item.total)}, sendo ${formatCurrencyBRL(item.fixedTotal)} fixos e ${formatCurrencyBRL(item.installmentTotal)} em parcelas${item.singleTotal > 0 ? `, mais ${formatCurrencyBRL(item.singleTotal)} avulsos` : ""}${income === null || balance === null ? "" : balance >= 0 ? `. Sobram ${formatCurrencyBRL(balance)}` : `. Faltam ${formatCurrencyBRL(-balance)}`}`}
              className={cn(
                "flex h-full min-w-0 flex-col rounded-xl py-1.5",
                index === shownIndex ? "bg-lime-soft" : index === 0 && "bg-sunken"
              )}
            >
              <Column
                item={item}
                income={income}
                balance={balance}
                max={max}
                labelClassName={labelVisibility(count)}
                dimmed={scrub.index !== null && scrub.index !== index}
                highlighted={index === shownIndex}
              />
            </button>
          );
        })}
      </div>

      <MonthAxis months={forecast.map((item) => item.month)} selectedMonth={forecast[0]?.month} warnings={warnings} />

      {hasIncome && (
        <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-muted">
          {hasSurplus && (
            <li className="flex items-center gap-2">
              <span className="h-3 w-3 flex-none rounded-[3px] border border-lime-line bg-lime" aria-hidden />
              {hasShortfall ? "Sobra do mês" : "Sobra do mês (o topo da coluna é a renda)"}
            </li>
          )}
          {hasShortfall && (
            <li className="flex items-center gap-2">
              <span className="hatch-over h-3 w-3 flex-none rounded-[3px] border border-bad" aria-hidden />
              Passa da renda (o traço marca onde ela acaba)
            </li>
          )}
        </ul>
      )}
    </div>
  );
}
