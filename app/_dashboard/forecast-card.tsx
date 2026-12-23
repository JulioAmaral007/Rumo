"use client";

import { ChartColumn } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import type { ForecastMonth, Insights } from "@/types/expense";
import type { MonthBalance } from "@/types/income";

import { ForecastBars } from "./forecast-bars";
import { describeForecast, getForecastColumns } from "./forecast-columns";

interface ForecastCardProps {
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

/** Do mês escolhido no topo em diante: quanto dá para juntar e onde o dinheiro aperta. */
export function ForecastCard(props: ForecastCardProps) {
  const { forecast, balances, insights, range, onRangeChange, dailyPlan, className } = props;
  const columns = getForecastColumns(forecast, balances, insights.freeFrom);
  const { title, subtitle } = describeForecast(columns, insights.freeFrom);
  const fixed = forecast[0]?.fixedTotal ?? 0;

  return (
    <Card id="futuro" className={cn("@container flex flex-col gap-[22px]", className)}>
      <CardTitle
        icon={ChartColumn}
        title={title}
        subtitle={subtitle}
        aside={<SegmentedControl aria-label="Período" options={RANGE_OPTIONS} value={range} onChange={onRangeChange} />}
      />
      <ForecastBars columns={columns} fixed={fixed} dailyPlan={dailyPlan} />
    </Card>
  );
}
