import { cn, formatCurrencyBRL } from "@/lib/utils";

import { PERSON_COLORS } from "./category";

export interface SplitPart {
  key: string;
  label: string;
  value: number;
}

/** Abaixo desta parte da barra o bloco é estreito demais para o nome: ele vai na frase embaixo. */
const NAMED_SHARE = 0.09;
/** Entre as duas, o nome só cabe com o card largo (no estreito ele sairia cortado). */
const ALWAYS_NAMED_SHARE = 0.14;
const list = new Intl.ListFormat("pt-BR");

interface SegmentProps {
  part: SplitPart;
  total: number;
  className: string;
}

/** Um bloco da barra, proporcional ao valor; o nome só entra quando cabe (nunca no celular). */
function Segment({ part, total, className }: SegmentProps) {
  return (
    <span
      className={cn("motion-size flex min-w-1.5 basis-0 flex-col justify-center overflow-hidden rounded-[6px] whitespace-nowrap", className)}
      style={{ flexGrow: part.value }}
      title={`${part.label}: ${formatCurrencyBRL(part.value)}`}
    >
      {part.value / total >= NAMED_SHARE && (
        <span
          className={cn(
            "hidden min-w-0 flex-col px-3 lg:px-4",
            part.value / total >= ALWAYS_NAMED_SHARE ? "@xl:flex" : "@3xl:flex"
          )}
        >
          <strong className="truncate text-[14px] font-bold lg:text-[15px]">{part.label}</strong>
          <span className="money text-[13px]">{formatCurrencyBRL(part.value)}</span>
        </span>
      )}
    </span>
  );
}

const BAR = "flex min-h-14 flex-1 gap-1 @xl:min-h-[92px]";

interface SplitBarsProps {
  /** As contas do mês, da maior para a menor. */
  costs: SplitPart[];
  /** O que abate antes de dividir. */
  incomes: SplitPart[];
  people: [string, string];
  share: number;
}

/**
 * "Para onde vai e quem paga": duas barras do mesmo tamanho, a de cima com as contas e a de baixo com quem paga (as
 * entradas e a metade de cada pessoa). No celular os nomes saem de dentro e vão todos para a legenda.
 */
export function SplitBars({ costs, incomes, people, share }: SplitBarsProps) {
  const total = costs.reduce((sum, part) => sum + part.value, 0);
  if (total <= 0) return null;

  const payers: (SplitPart & { color: string })[] = [
    ...incomes.map((part) => ({ ...part, color: "bg-asset-reserve text-on-asset" })),
    ...([0, 1] as const).map((person) => ({
      key: `person-${person}`,
      label: people[person],
      value: share,
      color: cn(PERSON_COLORS[person], "text-on-lime"),
    })),
  ].filter((part) => part.value > 0);
  const paidTotal = payers.reduce((sum, part) => sum + part.value, 0);
  /** "Os blocos sem nome são luz e internet.", para os que ficam abaixo de uma parte da barra. */
  const describeUnnamed = (share: number) => {
    const unnamed = costs.filter((part) => part.value / total < share);
    if (unnamed.length === 0) return "";
    const names = list.format(unnamed.map((part) => part.label));
    return ` ${unnamed.length > 1 ? "Os blocos sem nome são" : "O bloco sem nome é"} ${names}.`;
  };
  const describe = (parts: SplitPart[], of: number) =>
    list.format(parts.map((part) => `${part.label} ${Math.round((part.value / of) * 100)}%`));

  return (
    <div className="flex flex-1 flex-col gap-2.5">
      <div role="img" aria-label={`A casa custa: ${describe(costs, total)}`} className={BAR}>
        {costs.map((part) => (
          <Segment
            key={part.key}
            part={part}
            total={total}
            className={cn(
              "first:rounded-tl-[18px] last:rounded-tr-[18px]",
              part.key === "invoice" ? "bg-asset-fii text-on-asset" : "bg-raised text-ink"
            )}
          />
        ))}
      </div>
      <div role="img" aria-label={`Quem paga: ${describe(payers, paidTotal)}`} className={BAR}>
        {payers.map((part) => (
          <Segment
            key={part.key}
            part={part}
            total={paidTotal}
            className={cn("first:rounded-bl-[18px] last:rounded-br-[18px]", part.color)}
          />
        ))}
      </div>

      <p className="hidden text-[13px] text-muted @xl:block @3xl:hidden">
        As duas barras têm o mesmo tamanho.{describeUnnamed(ALWAYS_NAMED_SHARE)}
      </p>
      <p className="hidden text-[13px] text-muted @3xl:block">
        As duas barras têm o mesmo tamanho.{describeUnnamed(NAMED_SHARE)}
      </p>

      {/* No celular os blocos ficam sem nome: a legenda diz todos. */}
      <ul className="flex flex-col gap-1.5 text-[12.5px] @xl:hidden">
        {[...costs.map((part) => ({ ...part, color: part.key === "invoice" ? "bg-asset-fii" : "bg-raised" })), ...payers].map(
          (part) => (
            <li key={part.key} className="flex items-center gap-2">
              <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px] ring-1 ring-ink/30", part.color)} />
              <span className="min-w-0 flex-1 text-muted">{part.label}</span>
              <span className="money font-semibold text-ink">{formatCurrencyBRL(part.value)}</span>
            </li>
          )
        )}
      </ul>
    </div>
  );
}
