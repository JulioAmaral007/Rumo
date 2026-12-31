import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { MonthSummary } from "@/types/expense";

/** Um pedaço estreito demais não leva texto. */
const LABEL_SHARE = 0.14;
const SHORT_LABEL_SHARE = 0.07;
/** No celular a barra é curta: o número só cabe a partir daqui. */
const PHONE_LABEL_SHARE = 0.12;

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 1 });

interface Segment {
  label: string;
  value: number;
  className: string;
}

/** Os pedaços de uma das duas partes da barra; `total` é a barra inteira, de onde sai a porcentagem. */
function BarPart({ segments, total }: { segments: Segment[]; total: number }) {
  const value = segments.reduce((sum, segment) => sum + segment.value, 0);
  if (value <= 0) return null;

  return (
    <span className="motion-size flex min-w-1.5 basis-0 gap-1 overflow-hidden rounded-[16px]" style={{ flexGrow: value }}>
      {segments.map((segment) => {
        const share = segment.value / total;
        return (
          <span
            key={segment.label}
            className={cn(
              "motion-size flex min-w-1.5 basis-0 items-center overflow-hidden rounded-[5px] text-[13px] font-bold whitespace-nowrap sm:text-[15px]",
              share >= SHORT_LABEL_SHARE && "px-2.5 max-sm:justify-center max-sm:px-0.5 sm:px-4",
              segment.className
            )}
            style={{ flexGrow: segment.value }}
          >
            {share >= SHORT_LABEL_SHARE && (
              <span className={cn(share < PHONE_LABEL_SHARE && "max-sm:hidden")}>
                {share >= LABEL_SHARE && <span className="max-sm:hidden">{segment.label}, </span>}
                {percent.format(share)}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}

function PartLabel({ label, value, className }: { label: string; value: number; className?: string }) {
  return (
    <span className={cn("flex min-w-0 flex-col sm:flex-row sm:items-baseline sm:gap-2", className)}>
      <span className="text-[13px] text-muted">{label}</span>
      <span className="money text-[15px] font-bold">{formatCurrencyBRL(value)}</span>
    </span>
  );
}

interface SalaryBarProps {
  summary: MonthSummary;
  /** O salário do mês (o já ganho mais o previsto); `null` quando não se sabe. */
  income: number | null;
  isClosed: boolean;
}

/**
 * O salário do mês em duas partes: as contas (fixos e parcelas) e a sobra. Os avulsos ficam dentro da sobra, porque é
 * ela que paga por eles.
 */
export function SalaryBar({ summary, income, isClosed }: SalaryBarProps) {
  const { fixedTotal, installmentTotal, singleTotal } = summary;
  const bills = round2(fixedTotal + installmentTotal);
  const surplus = income === null ? null : round2(income - bills);
  const isShort = surplus !== null && surplus < 0;

  const billSegments: Segment[] = [
    { label: "Fixos", value: fixedTotal, className: "bg-accent text-on-ink" },
    { label: "Parcelas", value: installmentTotal, className: "bg-parcel text-on-asset" },
  ].filter((segment) => segment.value > 0);
  const surplusSegments: Segment[] = [
    { label: singleTotal > 0 ? "Resta" : "Sobra", value: Math.max(0, round2((surplus ?? 0) - singleTotal)), className: "bg-lime text-on-lime" },
    { label: "Avulsos", value: singleTotal, className: "bg-single text-on-ink" },
  ].filter((segment) => segment.value > 0);

  const shown = [...billSegments, ...surplusSegments];
  const total = shown.reduce((sum, segment) => sum + segment.value, 0);
  const description = shown.map((segment) => `${segment.label} ${percent.format(segment.value / total)}`).join(", ");
  const surplusLabel = isShort ? "Falta" : "Sobra";
  // Com avulsos, este número é o de antes deles: não é a sobra que o topo do painel mostra.
  const surplusWhen = singleTotal > 0 ? "antes dos avulsos" : isClosed ? "do mês" : "no fim do mês";

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex items-end justify-between gap-4 text-ink">
        <PartLabel label="Fixos e parcelas" value={bills} />
        {surplus !== null && (
          <PartLabel
            label={`${surplusLabel}${isClosed ? "" : " prevista"} ${surplusWhen}`}
            value={Math.abs(surplus)}
            className={cn("items-end text-right", isShort && "text-bad")}
          />
        )}
      </div>
      {/* O vão maior separa as duas partes; dentro de cada uma, os pedaços ficam juntos. */}
      <div role="img" aria-label={description} className="flex h-11 gap-2.5">
        <BarPart segments={billSegments} total={total} />
        <BarPart segments={surplusSegments} total={total} />
      </div>
    </div>
  );
}
