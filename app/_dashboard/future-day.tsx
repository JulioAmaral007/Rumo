"use client";

import { useState } from "react";
import { CalendarOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { dayLabel } from "@/lib/month";
import { formatCurrencyBRL } from "@/lib/utils";
import type { EarningDay } from "@/types/income";

import { planTimeOffWithToast, removeTimeOffWithToast } from "./time-off-toast";

interface FutureDayProps {
  day: EarningDay;
  today: string;
  /** Abre a janela de folgas já nesse dia, para marcar um período. */
  onPlanTimeOff: (date: string) => void;
}

/** O que o dia vale no previsto. */
function describeDay({ isTimeOff, holiday, planned }: EarningDay): string {
  if (isTimeOff) return "Este dia está fora do salário previsto. Se acabar trabalhando, é só lançar as horas quando ele chegar.";
  if (holiday) return `${holiday}: feriado, já fora do salário previsto.`;
  if (planned <= 0) return "Fim de semana: já fora do salário previsto.";
  return `Conta com ${formatCurrencyBRL(planned)} no salário previsto. As horas abrem para lançamento quando ele chegar.`;
}

/** Um dia que ainda não chegou, no lugar do formulário de horas: só dá para marcar ou desmarcar a folga. */
export function FutureDay({ day, today, onPlanTimeOff }: FutureDayProps) {
  const [isSaving, setIsSaving] = useState(false);
  const { date, isTimeOff, planned } = day;

  async function handleToggle() {
    setIsSaving(true);
    if (isTimeOff) await removeTimeOffWithToast({ start: date, end: date, dates: [date] }, today);
    else await planTimeOffWithToast({ start: date, end: date }, today);
    setIsSaving(false);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <p className="text-[15px] font-medium text-ink">{dayLabel(date)}</p>
        <h2 className="flex items-start gap-2.5 text-[24px] leading-[1.05] font-bold tracking-[-0.035em] text-ink sm:text-[28px]">
          <CalendarOff className="mt-[0.08em] h-6 w-6 flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">{isTimeOff ? "Folga marcada" : "Vai folgar nesse dia?"}</span>
        </h2>
        <p aria-live="polite" className="text-[14px] text-ink">
          {describeDay(day)}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {(isTimeOff || planned > 0) && (
          <Button variant="ink" onClick={handleToggle} disabled={isSaving}>
            {isTimeOff ? "Desmarcar folga" : "Marcar folga"}
          </Button>
        )}
        <Button variant="outline" onClick={() => onPlanTimeOff(date)}>
          {isTimeOff ? "Ver folgas" : "Marcar um período"}
        </Button>
      </div>
    </div>
  );
}
