"use client";

import { memo, useMemo } from "react";
import { Coins } from "lucide-react";

import { Card } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { dayMonthLabel, monthName } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getPassiveCoverage } from "@/services/overview.service";
import type { Asset, DividendSummary } from "@/types/asset";
import type { Income } from "@/types/income";
import type { WorkEquivalent } from "@/types/investment";
import type { DividendYear } from "@/types/portfolio-analysis";

import { formatShareExact } from "./asset-format";
import { DividendList, sharedRecordDate, type DividendsStatus } from "./dividend-list";
import { DividendYears } from "./dividend-years";

const formatDuration = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes));
const daysFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

/** As origens, na ordem em que enchem os blocos. */
const SOURCES = [
  { key: "netYield", color: "bg-lime" },
  { key: "dividends", color: "bg-deep-fill" },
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
    <li className="relative h-12 min-w-0 flex-1 basis-0 overflow-hidden rounded-[6px] bg-deep-empty">
      {fills.map((fill) => (
        <span
          key={fill.key}
          className={cn("absolute inset-x-0 motion-size", fill.color)}
          // Um pedaço pequeno ainda precisa aparecer.
          style={{ bottom: `${fill.from * 100}%`, height: `max(${fill.size * 100}%, 3px)` }}
        />
      ))}
    </li>
  );
}

/** O que os blocos cheios querem dizer, em palavras. */
function describeBlocks(days: number, workDays: number, hoursPerDay: string): string {
  const base = `Cada bloco é um dia de ${hoursPerDay}h seu.`;
  if (days <= 0) return `${base} Ainda não há nada rendendo neste mês.`;
  if (days < 0.95) return `${base} O dele ainda não enche o primeiro.`;
  if (days > workDays) return `${base} É ${daysFormat.format(days / workDays)} vezes o mês inteiro.`;
  return `${base} Os dele enchem ${daysFormat.format(days)} dos ${workDays}.`;
}

interface WorkMoneyCardProps {
  /** Os dias úteis do ciclo do mês: um bloco para cada. */
  workDays: number;
  work: WorkEquivalent;
  income: Pick<Income, "hourlyRate" | "hoursPerDay">;
  summary: DividendSummary;
  /** O recebido em cada ano até hoje, seja qual for o mês escolhido. */
  dividendYears: DividendYear[];
  /** Os gastos fixos do mês escolhido, para dizer quanto os proventos cobrem. */
  fixedMonthly: number;
  assets: Asset[];
  status: DividendsStatus;
  className?: string;
}

/**
 * O que o dinheiro rende no mês medido no trabalho de quem ganha por hora: cada bloco é um dia de jornada, e o
 * rendimento da reserva e os proventos vão enchendo um por um. Embaixo, os proventos do mês e os de cada ano.
 */
export const WorkMoneyCard = memo(function WorkMoneyCard(props: WorkMoneyCardProps) {
  const { workDays, work, income, summary, dividendYears, fixedMonthly, assets, status, className } = props;
  const coverage = useMemo(() => getPassiveCoverage(summary, fixedMonthly), [summary, fixedMonthly]);
  const hoursPerDay = income.hoursPerDay.toLocaleString("pt-BR");
  // Passando do mês inteiro, os blocos mostram só a proporção entre as origens.
  const shrink = work.days > workDays ? workDays / work.days : 1;
  const tiles = getTiles(
    SOURCES.map((source) => ({ ...source, days: work[source.key].days * shrink })),
    workDays
  );
  const recordDate = sharedRecordDate(summary.payments);
  const hasJcp = summary.payments.some((payment) => payment.label === "JCP");
  const footnote = [
    coverage.share === null
      ? null
      : `Os proventos já recebidos cobrem ${formatShareExact(coverage.share)} dos seus gastos fixos, na média do mês.`,
    summary.payments.length > 0
      ? `Valores brutos${recordDate ? `, com data-com em ${dayMonthLabel(recordDate)}` : ""}${hasJcp ? " (o JCP tem imposto retido na fonte)" : ""}.`
      : null,
    "O rendimento da reserva é estimado.",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Card className={cn("flex flex-col gap-5 bg-deep text-on-deep", className)}>
      <div className="flex flex-col gap-1.5">
        <h2 className="money flex items-start gap-2.5 text-[19px] leading-[1.15] font-bold tracking-[-0.03em] sm:text-[22px]">
          <Coins className="mt-[0.1em] h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">
            {work.amount > 0
              ? `Seu dinheiro trabalhou ${formatDuration(work.minutes)} por você`
              : "Seu dinheiro ainda não trabalhou este mês"}
          </span>
        </h2>
        <p className="money text-[14px] text-on-deep-muted sm:text-[15px]">
          Em {monthName(summary.month)} ele rende {formatCurrencyBRL(work.amount)}, a {formatCurrencyBRL(income.hourlyRate)} a
          sua hora. São <span aria-hidden className="mr-1 inline-block size-2.5 rounded-[3px] bg-lime" />
          {formatCurrencyBRL(work.netYield.amount)} da reserva, já sem IR, e{" "}
          <span aria-hidden className="mr-1 inline-block size-2.5 rounded-[3px] bg-deep-fill" />
          {formatCurrencyBRL(work.dividends.amount)} de proventos.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="sr-only">{`${daysFormat.format(work.days)} de ${workDays} dias de trabalho de ${hoursPerDay} horas.`}</p>
        <ol className="flex gap-1" aria-hidden>
          {tiles.map((fills, index) => (
            <Tile key={index} fills={fills} />
          ))}
        </ol>
        <p className="text-[13px] text-on-deep-muted">{describeBlocks(work.days, workDays, hoursPerDay)}</p>
      </div>

      {assets.length > 0 && <DividendList summary={summary} assets={assets} status={status} />}
      {/* Sem a resposta da B3, o ano de hoje pareceria uma queda. */}
      {!(status.isLoading && status.result === null) && <DividendYears years={dividendYears} />}

      <p className="money mt-auto text-[13px] text-on-deep-muted">{footnote}</p>
    </Card>
  );
});
