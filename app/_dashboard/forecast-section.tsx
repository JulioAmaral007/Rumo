"use client";

import { useState } from "react";
import { ChartColumn, Table2 } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";

import { ForecastChart } from "./forecast-chart";
import { ForecastTable } from "./forecast-table";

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

const VIEW_OPTIONS = [
  { value: "chart" as const, label: <ChartColumn className="h-4 w-4" />, title: "Ver gráfico" },
  { value: "table" as const, label: <Table2 className="h-4 w-4" />, title: "Ver lista" },
];

/** Do mês escolhido no topo em diante: a renda cobre o que vem pela frente, e quanto dá para juntar? */
export function ForecastSection(props: ForecastSectionProps) {
  const { forecast, balances, range, onRangeChange, dailyPlan, className } = props;
  const [view, setView] = useState<"chart" | "table">("chart");

  return (
    <Card id="futuro" className={cn("flex flex-col", className)}>
      <CardHeader variant="panel" icon={ChartColumn} title="Próximos meses">
        <SegmentedControl aria-label="Período" options={RANGE_OPTIONS} value={range} onChange={onRangeChange} />
        <SegmentedControl aria-label="Formato" options={VIEW_OPTIONS} value={view} onChange={setView} />
      </CardHeader>

      {view === "table" ? (
        <ForecastTable forecast={forecast} balances={balances} />
      ) : (
        // A `key` zera a leitura do dedo quando o mês do topo ou o período mudam.
        <ForecastChart
          key={`${forecast[0]?.month}:${range}`}
          forecast={forecast}
          balances={balances}
          dailyPlan={dailyPlan}
        />
      )}
    </Card>
  );
}
