import { ChartPie } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { monthName } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as chartService from "@/services/chart.service";
import type { MonthSummary } from "@/types/expense";

import { ExpenseBreakdown } from "./expense-breakdown";

/** Quantos entram na frase de destaque. */
const HIGHLIGHT = 3;

const percent = new Intl.NumberFormat("pt-BR", { style: "percent", maximumFractionDigits: 0 });

/** O que mais pesa no mês. */
export function TopExpensesCard({ summary, className }: { summary: MonthSummary; className?: string }) {
  const items = chartService.getBreakdown(summary, Number.POSITIVE_INFINITY);
  if (items.length === 0) return null;

  const topShare = items.slice(0, HIGHLIGHT).reduce((sum, item) => sum + item.share, 0);

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader
        icon={ChartPie}
        title="Onde pesa"
        aside={
          items.length > HIGHLIGHT
            ? `os ${HIGHLIGHT} maiores somam ${percent.format(topShare)} do mês`
            : `em ${monthName(summary.month)}`
        }
      />

      {/* A `key` recomeça a seleção ao trocar de mês. */}
      <ExpenseBreakdown key={summary.month} items={items} />
    </Card>
  );
}
