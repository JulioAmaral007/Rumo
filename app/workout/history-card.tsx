import { memo } from "react";
import { ChevronDown, History } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { dayMonthLabel, monthName } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as workoutService from "@/services/workout.service";
import type { HistoryDay } from "@/types/workout";
import type { MonthKey } from "@/types/month";

interface HistoryCardProps {
  days: readonly HistoryDay[];
  /** O mês na tela quando não é o de agora: a lista é só dele. */
  month: MonthKey | null;
  className?: string;
}

/** Os treinos anotados, um por linha; abrir mostra as cargas de cada exercício. */
export const HistoryCard = memo(function HistoryCard({ days, month, className }: HistoryCardProps) {
  return (
    <Card className={cn("flex flex-col gap-[22px]", className)}>
      <CardTitle
        icon={History}
        title={month ? `Treinos de ${monthName(month)}` : "Últimos treinos"}
        subtitle="Toque em um dia para ver as cargas e as anotações."
      />
      {days.length === 0 ? (
        <p className="grid min-h-[220px] flex-1 place-items-center rounded-[20px] bg-sunken p-6 text-center text-[15px] text-muted">
          {month ? "Nenhum treino anotado neste mês." : "Nenhum treino anotado ainda. O de hoje aparece aqui."}
        </p>
      ) : (
        <ul>
          {days.map((day) => (
            <li key={day.date} className="border-t border-line">
              <details className="group">
                <summary className="flex min-h-[68px] cursor-pointer list-none items-center gap-3.5 py-2.5 text-[15px] font-bold text-ink sm:text-[16px] [&::-webkit-details-marker]:hidden">
                  <span className="w-[52px] flex-none font-medium text-muted">{dayMonthLabel(day.date)}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    {day.session}
                    {day.note && <span className="text-[14px] font-normal text-muted">{day.note}</span>}
                  </span>
                  <span className="text-[14px] font-medium whitespace-nowrap">
                    {day.sets} {day.sets === 1 ? "série" : "séries"}
                  </span>
                  <ChevronDown className="h-5 w-5 flex-none transition-transform group-open:rotate-180" aria-hidden />
                </summary>
                <ul className="flex flex-col gap-1.5 pb-4 text-[14px] text-ink sm:pl-[66px]">
                  {day.lines.map((line) => (
                    <li key={line.id} className="flex justify-between gap-4">
                      <span className="min-w-0">{line.name}</span>
                      <span className="text-right text-muted">{workoutService.describeSets(line.entry.sets)}</span>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
});
