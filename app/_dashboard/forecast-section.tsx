"use client";

import { useState } from "react";
import { ChartColumn, Table2 } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import type { ForecastMonth } from "@/types/expense";
import type { MonthBalance } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { ForecastChart } from "./forecast-chart";
import { ForecastTable } from "./forecast-table";

interface ForecastSectionProps {
  forecast: ForecastMonth[];
  balances: MonthBalance[];
  range: number;
  onRangeChange: (range: number) => void;
  selectedMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
  className?: string;
}

const RANGE_OPTIONS = [6, 12, 24].map((value) => ({ value, label: `${value}m`, title: `${value} meses` }));

const VIEW_OPTIONS = [
  { value: "chart" as const, label: <ChartColumn className="h-3.5 w-3.5" />, title: "Ver gráfico" },
  { value: "table" as const, label: <Table2 className="h-3.5 w-3.5" />, title: "Ver tabela" },
];

/** O futuro: quanto cada mês já tem comprometido. */
export function ForecastSection(props: ForecastSectionProps) {
  const { forecast, balances, range, onRangeChange, selectedMonth, onSelectMonth, className } = props;
  const [view, setView] = useState<"chart" | "table">("chart");

  return (
    <Card id="futuro" className={cn("flex flex-col", className)}>
      <CardHeader title="próximos meses">
        <SegmentedControl aria-label="Período" options={RANGE_OPTIONS} value={range} onChange={onRangeChange} />
        <SegmentedControl aria-label="Formato" options={VIEW_OPTIONS} value={view} onChange={setView} />
      </CardHeader>

      {view === "table" ? (
        <ForecastTable
          forecast={forecast}
          balances={balances}
          selectedMonth={selectedMonth}
          onSelectMonth={onSelectMonth}
        />
      ) : (
        <ForecastChart
          forecast={forecast}
          balances={balances}
          selectedMonth={selectedMonth}
          onSelectMonth={onSelectMonth}
        />
      )}
    </Card>
  );
}
