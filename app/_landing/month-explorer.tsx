"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { MONTH_NAMES, dayMonthLabel, parseMonthKey } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getMonthSpread, simulateMonth, type SimulatorResult } from "@/services/landing-simulator.service";

import { EXAMPLE } from "./landing-data";
import { formatWhole } from "./landing-ui";
import { MapStage, STAGE_FLOAT } from "./map-stage";
import { MonthCalculator, type CalculatorValues } from "./month-calculator";
import { MonthGallery } from "./month-gallery";
import type { MonthLandscape } from "./month-landscapes";
import { MonthMap } from "./month-map";

const ARROW = "flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full bg-raised transition hover:bg-track active:scale-95";

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <span className="flex flex-col">
      <strong className="money whitespace-nowrap text-[18px] font-bold leading-tight tracking-[-0.03em] sm:text-[22px]">{value}</strong>
      <span className="text-[13px] text-muted sm:text-[14px]">{label}</span>
    </span>
  );
}

function MonthSummary({ name, result }: { name: string; result: SimulatorResult }) {
  const isShort = result.surplus < 0;
  return (
    <div
      aria-live="polite"
      className={cn(
        STAGE_FLOAT,
        "flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-5 px-[18px] sm:gap-x-6 py-5 sm:px-7 md:max-xl:flex-col md:max-xl:items-start md:max-xl:justify-center xl:bottom-6 xl:left-[388px] xl:right-6 min-[87.5rem]:left-[420px]"
      )}
    >
      <span className="flex flex-col gap-1 max-sm:w-full">
        <span className="text-[14px] text-muted">
          {isShort ? "Vai faltar em" : "Deve sobrar em"} {name.toLowerCase()}
        </span>
        <strong className={cn("money whitespace-nowrap text-[40px] font-bold leading-none tracking-[-0.05em] sm:text-[46px]", isShort && "text-bad")}>
          {formatWhole(Math.abs(result.surplus))}
        </strong>
      </span>
      <Figure value={result.coverDate ? dayMonthLabel(result.coverDate) : "não fecha"} label="contas pagas" />
      <Figure value={`${result.daysLeft} ${result.daysLeft === 1 ? "dia" : "dias"}`} label={result.daysLeft === 1 ? "fica com você" : "ficam com você"} />
      <Figure value={formatWhole(result.income)} label="vai receber" />
    </div>
  );
}

/** O mapa do mês com a conta para mexer e, embaixo, os 12 meses para escolher qual deles aparece. */
export function MonthExplorer({ landscapes }: { landscapes: readonly MonthLandscape[] }) {
  const [index, setIndex] = useState(0);
  const [values, setValues] = useState<CalculatorValues>({
    hourlyRate: EXAMPLE.hourlyRate,
    hoursPerDay: EXAMPLE.hoursPerDay,
    monthlyBills: EXAMPLE.bills,
  });
  const results = useMemo(() => landscapes.map(({ month }) => simulateMonth({ month, ...values })), [landscapes, values]);
  const spread = useMemo(() => getMonthSpread(landscapes.map(({ month }) => month), results[0].daily), [landscapes, results]);
  const landscape = landscapes[index];
  const result = results[index];
  const name = MONTH_NAMES[parseMonthKey(landscape.month).monthIndex];
  const step = (by: number) => setIndex((current) => (current + by + landscapes.length) % landscapes.length);

  return (
    <>
      <div className="mt-8 sm:mt-11">
        <MapStage height="month" map={<MonthMap landscape={landscape} result={result} />}>
          <div className={cn(STAGE_FLOAT, "flex items-center justify-between gap-5 py-2 pl-5 pr-2 md:max-xl:col-span-2 xl:right-6 xl:top-6 xl:min-w-[290px]")}>
            <span className="flex flex-col" aria-live="polite">
              <strong className="text-[17px] font-bold leading-tight tracking-[-0.02em]">{name}</strong>
              <span className="text-[14px] text-muted">{landscape.name}</span>
            </span>
            <span className="flex gap-1.5">
              <button type="button" aria-label="Mês anterior" onClick={() => step(-1)} className={ARROW}>
                <ChevronLeft className="h-5 w-5" aria-hidden />
              </button>
              <button type="button" aria-label="Próximo mês" onClick={() => step(1)} className={ARROW}>
                <ChevronRight className="h-5 w-5" aria-hidden />
              </button>
            </span>
          </div>
          <MonthCalculator values={values} result={result} onChange={(change) => setValues((current) => ({ ...current, ...change }))} />
          <MonthSummary name={name} result={result} />
        </MapStage>
        <div className="mt-[18px] flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-muted">
          <span className="flex items-center gap-2.5">
            <span aria-hidden className="h-2.5 w-7 rounded-full bg-[var(--scene-sailed)]" />
            trecho que paga as contas
          </span>
          <span className="flex items-center gap-2.5">
            <span aria-hidden className="h-2.5 w-7 flex-none rounded-full bg-[var(--scene-ahead)]" />
            trecho que fica com você. Cada ponto é um dia de trabalho.
          </span>
        </div>
      </div>
      <MonthGallery
        months={landscapes.map((item, position) => ({
          landscape: item,
          surplus: results[position].surplus,
          workDays: results[position].workDays,
        }))}
        selected={landscape.month}
        spread={spread}
        onSelect={(month) => setIndex(landscapes.findIndex((item) => item.month === month))}
      />
    </>
  );
}
