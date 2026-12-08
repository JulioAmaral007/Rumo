import { Clock } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CycleEarnings } from "@/types/income";

import { EarningForm } from "./earning-form";

interface TodayCardProps {
  earnings: CycleEarnings;
  /** O dia aberto: hoje, a menos que se tenha escolhido outro no calendário. */
  selectedDate: string;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  /** É com ele que as horas lançadas viram o valor do dia. */
  hourlyRate: number;
  /** A jornada combinada, lançada de um toque pelo "Dia normal". */
  hoursPerDay: number;
  className?: string;
}

/**
 * "Lançar hoje": o lançamento diário, a ação mais frequente do app, num cartão escuro de destaque ao lado do resumo do
 * mês. É também o formulário de qualquer dia do ciclo: ao tocar noutro dia do calendário, é ele que abre, e o título
 * deixa de dizer "hoje".
 */
export function TodayCard({ earnings, selectedDate, today, hourlyRate, hoursPerDay, className }: TodayCardProps) {
  const selected = earnings.days.find((day) => day.date === selectedDate);
  const isToday = selectedDate === today;

  return (
    <Card
      id="hoje"
      aria-label={isToday ? "Lançar hoje" : "Lançar horas do dia"}
      className={cn("flex flex-col gap-5 border-deep bg-deep text-on-deep sm:p-8", className)}
    >
      <p className="eyebrow flex items-center gap-2 text-[13px] font-semibold text-lime">
        <Clock className="h-4 w-4 flex-none" strokeWidth={2} aria-hidden />
        {isToday ? "Lançar hoje" : "Lançar horas"}
      </p>

      {selected && selected.date <= today ? (
        // A `key` recomeça o formulário ao trocar de dia ou quando o que está salvo muda.
        <EarningForm
          key={`${selected.date}:${selected.amount ?? ""}:${selected.hours?.morning}:${selected.hours?.afternoon}`}
          day={selected}
          today={today}
          earnings={earnings}
          hourlyRate={hourlyRate}
          hoursPerDay={hoursPerDay}
        />
      ) : (
        <p className="rounded-[20px] bg-deep-empty p-[18px] text-[13px] text-on-deep-muted">
          Os dias abrem para lançamento quando chegarem.
        </p>
      )}
    </Card>
  );
}
