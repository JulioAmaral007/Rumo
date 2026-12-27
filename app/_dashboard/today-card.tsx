import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CatchUp, Coverage, CycleEarnings, CycleRecovery } from "@/types/income";

import { CoverageBlock } from "./coverage-block";
import { EarningForm } from "./earning-form";
import { FutureDay } from "./future-day";

interface TodayCardProps {
  earnings: CycleEarnings;
  /** O dia aberto: hoje, a menos que se tenha escolhido outro na faixa de dias. */
  selectedDate: string;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  /** É com ele que as horas lançadas viram o valor do dia. */
  hourlyRate: number;
  /** A jornada combinada: a meta do cronômetro. */
  hoursPerDay: number;
  /** `null` sem contas no mês: não há o que cobrir. */
  coverage: Coverage | null;
  recovery: CycleRecovery;
  catchUp: CatchUp | null;
  /** Abre a janela de folgas, com o período começando em `date`. */
  onPlanTimeOff: (date: string) => void;
  className?: string;
}

/**
 * "Lançar hoje": o lançamento diário, a ação mais frequente do app, no cartão lima ao lado do salário. É também o
 * formulário de qualquer dia do ciclo (ao tocar noutro dia da faixa, é ele que abre), e embaixo diz quanto trabalho
 * falta para pagar as contas.
 */
export function TodayCard(props: TodayCardProps) {
  const { earnings, selectedDate, today, hourlyRate, hoursPerDay, coverage, recovery, catchUp, onPlanTimeOff, className } = props;
  const selected = earnings.days.find((day) => day.date === selectedDate);

  return (
    <Card
      id="hoje"
      aria-label={selectedDate === today ? "Lançar hoje" : "Dia escolhido"}
      className={cn("lime-scope flex flex-col gap-4 bg-lime text-ink", className)}
    >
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
      ) : selected ? (
        <FutureDay key={selected.date} day={selected} today={today} onPlanTimeOff={onPlanTimeOff} />
      ) : null}

      {coverage && (
        <CoverageBlock earnings={earnings} coverage={coverage} recovery={recovery} catchUp={catchUp} today={today} />
      )}
    </Card>
  );
}
