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
interface TopExpensesCardProps {
  summary: MonthSummary;
  /** O valor da hora de hoje: cada gasto também aparece em horas de trabalho. */
  hourlyRate: number;
  className?: string;
}

export function TopExpensesCard({ summary, hourlyRate, className }: TopExpensesCardProps) {
  const items = chartService.getBreakdown(summary, Number.POSITIVE_INFINITY);
  if (items.length === 0) return null;

  const topShare = items.slice(0, HIGHLIGHT).reduce((sum, item) => sum + item.share, 0);

  return (
    <Card className={cn("flex flex-col", className)}>
      <CardHeader
        variant="panel"
        icon={ChartPie}
        title="Onde pesa"
        subtitle={
          items.length > HIGHLIGHT ? (
            <>
              Os {HIGHLIGHT} maiores gastos somam{" "}
              <strong className="font-semibold text-ink">{percent.format(topShare)} do mês</strong>.
            </>
          ) : (
            `Em ${monthName(summary.month)}.`
          )
        }
      />

      {/* A `key` recomeça a seleção ao trocar de mês. */}
      <ExpenseBreakdown key={summary.month} items={items} hourlyRate={hourlyRate} />
    </Card>
  );
}
