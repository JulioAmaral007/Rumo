import { Hourglass } from "lucide-react";

import { Card } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Income } from "@/types/income";
import type { WorkAmount, WorkEquivalent } from "@/types/investment";

const formatDuration = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes));
const daysFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** As origens, na ordem em que enchem os blocos. */
const SOURCES = [
  { key: "netYield", label: "Reserva, sem IR", color: "bg-lime", dot: "bg-lime" },
  { key: "dividends", label: "Proventos", color: "bg-deep-fill", dot: "bg-deep-fill" },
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

function Tile({ fills }: { fills: Fill[] }) {
  return (
    <li className="relative h-10 min-w-0 flex-1 basis-0 overflow-hidden rounded-[4px] bg-deep-empty">
      {fills.map((fill) => (
        <span
          key={fill.key}
          className={cn("absolute inset-x-0 motion-size", fill.color, fill.from > 0 && "border-b-2 border-deep")}
          // Um pedaço pequeno ainda precisa aparecer.
          style={{ bottom: `${fill.from * 100}%`, height: `max(${fill.size * 100}%, 3px)` }}
        />
      ))}
    </li>
  );
}

function SourceRow({ source, work }: { source: (typeof SOURCES)[number]; work: WorkAmount }) {
  return (
    <li className="flex items-center gap-2.5 border-t border-deep-line py-3 text-[14px]">
      <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", source.dot)} aria-hidden />
      <span className="min-w-0 flex-1 truncate">{source.label}</span>
      <strong className="money font-semibold">{formatCurrencyBRL(work.amount)}</strong>
      <span className="w-[3.25rem] text-right text-on-deep-muted">{formatDuration(work.minutes)}</span>
    </li>
  );
}

interface WorkMoneyCardProps {
  /** Os dias úteis do ciclo do mês: um bloco para cada. */
  workDays: number;
  work: WorkEquivalent;
  income: Pick<Income, "hourlyRate" | "hoursPerDay">;
  className?: string;
}

/**
 * O que o dinheiro rende no mês medido no trabalho de quem ganha por hora: cada bloco é um dia de jornada, e o
 * rendimento e os proventos vão enchendo um por um, como os dias do calendário de ganhos.
 */
export function WorkMoneyCard({ workDays, work, income, className }: WorkMoneyCardProps) {
  const hoursPerDay = income.hoursPerDay.toLocaleString("pt-BR");
  const isOver = work.days > workDays;
  // Passando do mês inteiro, os blocos mostram só a proporção entre as origens.
  const shrink = isOver ? workDays / work.days : 1;
  const tiles = getTiles(
    SOURCES.map((source) => ({ key: source.key, color: source.color, days: work[source.key].days * shrink })),
    workDays
  );

  return (
    <Card className={cn("flex flex-col gap-6 border-deep bg-deep text-on-deep sm:p-8", className)}>
      <div className="flex flex-col gap-2.5">
        <h2 className="flex items-center gap-2 text-[13px] font-semibold uppercase tracking-[0.08em] text-lime">
          <Hourglass className="h-4 w-4 flex-none" strokeWidth={2} aria-hidden />
          Seu dinheiro trabalhando
        </h2>
        <p className="display text-[clamp(44px,6vw,64px)] leading-none tracking-[-0.04em]">
          {formatDuration(work.minutes)}
        </p>
        <p className="text-[15px] leading-normal text-on-deep-muted">
          {work.amount > 0 ? (
            <>
              de trabalho seu, a {formatCurrencyBRL(income.hourlyRate)} por hora, entram sem você trabalhar
              {isOver ? `: ${daysFormat.format(work.days / workDays)} vezes os ${workDays} dias úteis do mês.` : "."}
            </>
          ) : (
            "Nada rendendo neste mês: os blocos se enchem com o rendimento do guardado e os proventos."
          )}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="sr-only">{`${daysFormat.format(work.days)} de ${workDays} dias de trabalho de ${hoursPerDay} horas.`}</p>
        <ol className="flex gap-[3px]" aria-hidden>
          {tiles.map((fills, index) => (
            <Tile key={index} fills={fills} />
          ))}
        </ol>
        <p className="text-[12px] text-on-deep-muted">
          {workDays} dias úteis no ciclo do salário · cada bloco é um dia de {hoursPerDay}h
        </p>
      </div>

      <ul>
        {SOURCES.map((source) => (
          <SourceRow key={source.key} source={source} work={work[source.key]} />
        ))}
      </ul>
      <p className="-mt-3 text-[12px] text-on-deep-muted">
        O rendimento é estimado; os proventos são os do mês, recebidos e a receber, pelo valor bruto.
      </p>
    </Card>
  );
}
