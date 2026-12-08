"use client";

import { ChartColumn } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";

import { ForecastChart } from "./forecast-chart";

interface ForecastSectionProps {
  forecast: ForecastMonth[];
  balances: MonthBalance[];
  range: number;
  onRangeChange: (range: number) => void;
  /** Quanto vale um dia normal de trabalho. */
  dailyPlan: number;
  className?: string;
}

const RANGE_OPTIONS = [6, 12, 24].map((value) => ({ value, label: `${value}m`, title: `${value} meses` }));

/** Do mês escolhido no topo em diante: a renda cobre o que vem pela frente, e quanto dá para juntar? */
export function ForecastSection(props: ForecastSectionProps) {
  const { forecast, balances, range, onRangeChange, dailyPlan, className } = props;

  return (
    <Card id="futuro" className={cn("flex flex-col", className)}>
      <CardHeader variant="panel" icon={ChartColumn} title="Próximos meses">
        <SegmentedControl aria-label="Período" options={RANGE_OPTIONS} value={range} onChange={onRangeChange} />
      </CardHeader>

      {/* A `key` zera a leitura do dedo quando o mês do topo ou o período mudam. */}
      <ForecastChart
        key={`${forecast[0]?.month}:${range}`}
        forecast={forecast}
        balances={balances}
        dailyPlan={dailyPlan}
      />
    </Card>
  );
}
