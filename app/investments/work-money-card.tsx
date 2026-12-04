import { Hourglass } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Income } from "@/types/income";
import type { WorkAmount, WorkEquivalent } from "@/types/investment";
import type { MonthKey } from "@/types/month";

const formatDuration = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes));
const daysFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** As origens, na ordem em que enchem os blocos. */
const SOURCES = [
  { key: "netYield", label: "Guardado sem IR", color: "bg-lime", dot: "border border-lime-line bg-lime" },
  { key: "dividends", label: "Proventos", color: "bg-slice-1", dot: "bg-slice-1" },
] as const;

interface Fill {
  key: string;
  color: string;
  /** Onde começa e quanto ocupa do bloco, de 0 a 1. */
  from: number;
  size: number;
}

/** O pedaço de cada origem em cada bloco: um dia começa onde o anterior parou, e a origem seguinte também. */
function getTiles(parts: { key: string; color: string; days: number }[], count: number): Fill[][] {
  const ranges = parts.map((part, index) => {
    const start = parts.slice(0, index).reduce((sum, item) => sum + item.days, 0);
    return { ...part, start, end: start + part.days };
  });

  return Array.from({ length: count }, (_, tile) =>
    ranges.flatMap(({ key, color, start, end }) => {
      const from = Math.max(start, tile);
      const size = Math.min(end, tile + 1) - from;
      return size > 0.001 ? [{ key, color, from: from - tile, size }] : [];
    })
  );
}

function Tile({ number, fills }: { number: number; fills: Fill[] }) {
  return (
    <li className="relative min-h-11 overflow-hidden rounded-xl bg-sunken ring-1 ring-inset ring-line">
      {fills.map((fill) => (
        <span
          key={fill.key}
          className={cn("absolute inset-x-0 motion-size", fill.color, fill.from > 0 && "border-b-2 border-surface")}
          // Um pedaço pequeno ainda precisa aparecer.
          style={{ bottom: `${fill.from * 100}%`, height: `max(${fill.size * 100}%, 4px)` }}
        />
      ))}
      <span className="absolute top-1 left-1.5 rounded-[5px] bg-surface/85 px-1 text-[10.5px] leading-4 text-muted">
        {number}
      </span>
    </li>
  );
}

function SourceRow({ source, work }: { source: (typeof SOURCES)[number]; work: WorkAmount }) {
  return (
    <li className="grid grid-cols-[10px_minmax(0,1fr)_auto_3.25rem] items-center gap-2.5 border-t border-line py-2.5">
      <span className={cn("h-2.5 w-2.5 rounded-[3px]", source.dot)} aria-hidden />
      <span className="truncate text-[14px] font-medium text-ink">{source.label}</span>
      <span className="money text-right text-[14px] font-semibold text-ink">{formatCurrencyBRL(work.amount)}</span>
      <span className="text-right text-[12.5px] text-muted">{formatDuration(work.minutes)}</span>
    </li>
  );
}

interface WorkMoneyCardProps {
  month: MonthKey;
  work: WorkEquivalent;
  /** Os dias úteis do ciclo do mês: um bloco para cada. */
  workDays: number;
  income: Pick<Income, "hourlyRate" | "hoursPerDay">;
  className?: string;
}

/**
 * O que o dinheiro rende no mês medido no trabalho de quem ganha por hora: cada bloco é um dia de jornada, e o
 * rendimento e os proventos vão enchendo um por um, como os dias do calendário de ganhos.
 */
export function WorkMoneyCard({ month, work, workDays, income, className }: WorkMoneyCardProps) {
  const hoursPerDay = income.hoursPerDay.toLocaleString("pt-BR");
  const isOver = work.days > workDays;
  // Passando do mês inteiro, os blocos mostram só a proporção entre as origens.
  const shrink = isOver ? workDays / work.days : 1;
  const tiles = getTiles(
    SOURCES.map((source) => ({ key: source.key, color: source.color, days: work[source.key].days * shrink })),
    workDays
  );

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader icon={Hourglass} title="Seu dinheiro trabalhando" aside={`em ${monthName(month)}`} />

      <p className="display text-[clamp(36px,4.6vw,54px)] leading-none text-ink">{formatDuration(work.minutes)}</p>
      <p className="mt-2.5 text-[13px] text-muted">
        {work.amount > 0 ? (
          <>
            de trabalho seu, a {formatCurrencyBRL(income.hourlyRate)} a hora, que entram sem você trabalhar
            {isOver
              ? `: ${daysFormat.format(work.days / workDays)} vezes os ${workDays} dias úteis do mês.`
              : "."}
          </>
        ) : (
          "Nada rendendo neste mês: os blocos se enchem com o rendimento do guardado e os proventos."
        )}
      </p>

      <p className="sr-only">
        {`${daysFormat.format(work.days)} de ${workDays} dias de trabalho de ${hoursPerDay} horas.`}
      </p>
      {/* Cinco por linha: uma semana de trabalho. */}
      <ol className="mt-5 grid min-h-0 flex-1 auto-rows-fr grid-cols-5 gap-1.5 sm:gap-2" aria-hidden>
        {tiles.map((fills, index) => (
          <Tile key={index} number={index + 1} fills={fills} />
        ))}
      </ol>

      <ul className="mt-4">
        {SOURCES.map((source) => (
          <SourceRow key={source.key} source={source} work={work[source.key]} />
        ))}
      </ul>

      <p className="pt-2 text-[12px] text-faint">
        Cada bloco é um dia de {hoursPerDay}h; são os {workDays} dias úteis do ciclo do salário. O rendimento é
        estimado; os proventos são os do mês, recebidos e a receber, pelo valor bruto.
      </p>
    </Card>
  );
}
