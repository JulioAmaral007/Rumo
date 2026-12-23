import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";

import type { ForecastColumn } from "./forecast-columns";

interface ForecastBarsProps {
  columns: ForecastColumn[];
  /** Os fixos do primeiro mês, já descontados da sobra. */
  fixed: number;
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
}

/** Altura, em px, do maior valor da janela. */
const SCALE = 200;
const whole = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const shortName = (column: ForecastColumn) => monthName(column.month).slice(0, 3);

/** A cor da sobra: a do mês na tela é o lima; a falta é hachurada. */
function barClass(column: ForecastColumn, index: number): string {
  if ((column.balance ?? 0) < 0) return "hatch-over border-2 border-bad";
  return index === 0 ? "bg-lime" : "bg-chart-soft";
}

function Value({ column, className }: { column: ForecastColumn; className?: string }) {
  const { balance, isTightest } = column;
  return (
    <span className={cn("money font-bold", (balance ?? 0) < 0 || isTightest ? "text-bad" : "text-ink", className)}>
      {balance === null ? "–" : `${balance < 0 ? "−" : ""}${whole.format(Math.abs(balance))}`}
    </span>
  );
}

/** Card largo: uma coluna por mês, a sobra para cima e o que ainda se paga em parcelas e avulsos para baixo. */
function Columns({ columns }: { columns: ForecastColumn[] }) {
  const max = Math.max(1, ...columns.map((column) => Math.max(Math.abs(column.balance ?? 0), column.installments + column.singles)));
  const height = (value: number) => `${(value / max) * SCALE}px`;
  const tallestBill = Math.max(0, ...columns.map((column) => column.installments + column.singles));
  const isDense = columns.length > 6;

  return (
    <div className={cn("hidden flex-1 gap-1 @xl:flex", isDense ? "@3xl:gap-2" : "gap-2")}>
      {columns.map((column, index) => (
        <div key={column.month} role="img" aria-label={column.description} className="flex min-w-0 flex-1 flex-col">
          <div className="flex min-h-[236px] flex-1 flex-col items-center justify-end gap-1.5">
            <Value column={column} className={cn("whitespace-nowrap", isDense ? "text-[12px] @3xl:text-[14px]" : "text-[14px]")} />
            <span
              className={cn("motion-size min-h-[3px] w-full rounded-t-[10px] rounded-b-[4px]", barClass(column, index))}
              style={{ height: height(Math.abs(column.balance ?? 0)) }}
            />
          </div>
          <span className={cn("py-2 text-center text-[13px] sm:text-[14px]", index === 0 ? "font-bold text-ink" : "text-muted")}>
            {shortName(column)}
          </span>
          <div className="flex flex-col gap-0.5" style={{ height: height(tallestBill) }}>
            {column.installments > 0 && (
              <span className="motion-size rounded-t-[4px] rounded-b-[8px] bg-parcel" style={{ height: height(column.installments) }} />
            )}
            {column.singles > 0 && (
              <span className="motion-size rounded-t-[4px] rounded-b-[8px] bg-single" style={{ height: height(column.singles) }} />
            )}
          </div>
          <span className={cn("h-10 pt-1 text-center leading-[1.3] text-muted", isDense ? "text-[11px]" : "text-[12.5px]")}>
            {column.flag}
          </span>
        </div>
      ))}
    </div>
  );
}

/** Card estreito: um mês por linha, sem rolagem de lado. */
function Rows({ columns }: { columns: ForecastColumn[] }) {
  const max = Math.max(1, ...columns.map((column) => Math.abs(column.balance ?? 0)));

  return (
    <ul className="flex flex-col gap-3 @xl:hidden">
      {columns.map((column, index) => (
        <li key={column.month} aria-label={column.description} className="flex flex-col gap-1">
          <span aria-hidden className="flex items-center gap-2.5">
            <span className={cn("w-8 flex-none text-[13px]", index === 0 ? "font-bold text-ink" : "text-muted")}>{shortName(column)}</span>
            <span className="min-w-0 flex-1">
              <span
                className={cn("motion-size block h-4 min-w-1 rounded-[5px]", barClass(column, index))}
                style={{ width: `${(Math.abs(column.balance ?? 0) / max) * 100}%` }}
              />
            </span>
            <Value column={column} className="w-14 flex-none text-right text-[14px]" />
          </span>
          {(column.installments > 0 || column.singles > 0 || column.flag) && (
            <span aria-hidden className="pl-[42px] text-[12.5px] text-muted">
              {[
                column.installments > 0 && `parcelas ${whole.format(column.installments)}`,
                column.singles > 0 && `avulsos ${whole.format(column.singles)}`,
                column.flag,
              ]
                .filter(Boolean)
                .join(" · ")}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}

function Key({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", className)} />
      {children}
    </span>
  );
}

/** As barras dos próximos meses e a legenda. */
export function ForecastBars({ columns, fixed, dailyPlan }: ForecastBarsProps) {
  const hasSingles = columns.some((column) => column.singles > 0);
  const hasShortfall = columns.some((column) => (column.balance ?? 0) < 0);

  return (
    <>
      <Columns columns={columns} />
      <Rows columns={columns} />
      <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[13px] text-muted">
        <Key className="bg-chart-soft">Sobra do mês</Key>
        {hasShortfall && <Key className="hatch-over border border-bad">Falta</Key>}
        <Key className="bg-parcel">Parcelas</Key>
        {hasSingles && <Key className="bg-single">Avulsos</Key>}
        <span>
          {fixed > 0 && `Já descontados os ${formatCurrencyBRL(fixed)} de fixos. `}
          Conta {formatCurrencyBRL(dailyPlan)} por dia útil.
        </span>
      </div>
    </>
  );
}
