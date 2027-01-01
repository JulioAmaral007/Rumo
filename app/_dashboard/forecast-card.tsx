"use client";

import { ChartColumn } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn, round2 } from "@/lib/utils";
import { getReserveDeposit } from "@/services/reserve-expense.service";
import type { ForecastMonth, Insights } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";
import type { YearSummary } from "@/types/year";

import { ForecastBars } from "./forecast-bars";
import { describeForecast, getForecastColumns } from "./forecast-columns";
import { YearSection } from "./year-section";

interface ForecastCardProps {
  /** O mês escolhido no topo. */
  month: MonthKey;
  /** O que o ano dele já rendeu; `null` sem lançamento. */
  year: YearSummary | null;
  /** Sem gastos cadastrados não há projeção: fica só o ano. */
  hasExpenses: boolean;
  forecast: ForecastMonth[];
  /** Na mesma ordem de `forecast`. */
  balances: MonthBalance[];
  insights: Insights;
  range: number;
  onRangeChange: (range: number) => void;
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
  className?: string;
}

const RANGE_OPTIONS = [6, 12].map((value) => ({ value, label: `${value} meses` }));

/**
 * Do mês escolhido no topo em diante, quanto dá para juntar e onde o dinheiro aperta; embaixo, o que o ano dele já
 * rendeu (pedido do dono, 2026-12-29: os dois num card só). Sobra e ganho são medidas diferentes: cada um tem as suas barras.
 */
export function ForecastCard(props: ForecastCardProps) {
  const { month, year, hasExpenses, forecast, balances, insights, range, onRangeChange, dailyPlan, className } = props;
  const columns = getForecastColumns(forecast, balances, insights.freeFrom);
  const reserved = round2(forecast.reduce((sum, item) => sum + getReserveDeposit(item), 0));
  const { title, subtitle } = describeForecast(columns, insights.freeFrom, reserved);
  const fixed = forecast[0]?.fixedTotal ?? 0;

  return (
    <Card id="futuro" className={cn("@container flex flex-col gap-[22px]", className)}>
      {hasExpenses && (
        <>
          <CardTitle
            icon={ChartColumn}
            title={title}
            subtitle={subtitle}
            aside={<SegmentedControl aria-label="Período" options={RANGE_OPTIONS} value={range} onChange={onRangeChange} />}
          />
          <ForecastBars columns={columns} fixed={fixed} dailyPlan={dailyPlan} />
        </>
      )}
      {hasExpenses && year && <hr className="border-line" />}
      {year && <YearSection summary={year} month={month} />}
    </Card>
  );
}
