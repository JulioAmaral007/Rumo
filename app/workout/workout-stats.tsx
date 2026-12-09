import { CalendarCheck, Dumbbell, Ruler, Scale } from "lucide-react";

import { StatCard } from "@/components/ui/stat-card";
import { formatDecimal } from "@/lib/decimal";
import { dayMonthLabel, daysBetweenDates } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getMeasureChange, getWeightTrend } from "@/services/workout-body.service";
import { CONSISTENCY_DAYS, MIN_EXERCISES_PER_SESSION, getConsistency } from "@/services/workout-volume.service";
import type { MeasureChange, Workout } from "@/types/workout";

import { formatDelta } from "./format";

interface WorkoutStatsProps {
  today: string;
  workout: Workout;
  className?: string;
}

/** A janela em que cintura, braço e coxa são comparadas: quatro semanas, como a constância. */
const MEASURE_WINDOW_DAYS = 28;

/** Uma medição com mais que isso de idade ganha a data, para o número não parecer de hoje. */
const STALE_DAYS = 14;

/** "−1 cm desde 12/11", ou o pedido de uma segunda medição. */
function describeChange(measure: MeasureChange): string {
  return measure.change !== null && measure.since !== null
    ? `${formatDelta(measure.change)} cm desde ${dayMonthLabel(measure.since)}`
    : "Registre em outro dia para ver a mudança";
}

/** "+0,5" ou "—" quando a medida não tem outra para comparar. */
function deltaOrDash(measure: MeasureChange | null): string {
  return measure?.change != null ? formatDelta(measure.change) : "—";
}

/** Peso: a média de 7 dias e o ritmo em kg por semana contra a faixa de ganho magro. */
function WeightStat({ today, workout }: WorkoutStatsProps) {
  const trend = getWeightTrend(workout.measures);
  if (!trend) {
    return (
      <StatCard label="Peso" icon={Scale} value="—">
        Registre o peso nas medidas
      </StatCard>
    );
  }

  const band = `${formatDecimal(trend.band.min, 2)}–${formatDecimal(trend.band.max, 2)}`;
  const verdict = { low: "abaixo da faixa", in: "dentro da faixa", high: "acima da faixa" } as const;
  const isStale = daysBetweenDates(trend.asOf, today) > STALE_DAYS;

  return (
    <StatCard label="Peso · média de 7 dias" icon={Scale} value={formatDecimal(trend.average, 1)} unit="kg">
      {trend.perWeek === null ? (
        "Com 3 pesagens em 10 dias o app mostra o ritmo"
      ) : (
        <>
          <strong className={cn("money font-semibold", trend.status === "in" ? "text-good" : "text-ink")}>
            {formatDelta(trend.perWeek)} kg/semana
          </strong>{" "}
          · {trend.status ? verdict[trend.status] : ""} ({band})
        </>
      )}
      {isStale && <span className="block text-faint">última pesagem em {dayMonthLabel(trend.asOf)}</span>}
    </StatCard>
  );
}

/** Os quatro números de quem treina para ganhar massa: constância, peso e as medidas que dizem se o ganho é músculo. */
export function WorkoutStats({ today, workout, className }: WorkoutStatsProps) {
  const consistency = getConsistency(workout, today);
  const waist = getMeasureChange(workout.measures, "waist", MEASURE_WINDOW_DAYS);
  const arm = getMeasureChange(workout.measures, "arm", MEASURE_WINDOW_DAYS);
  const thigh = getMeasureChange(workout.measures, "thigh", MEASURE_WINDOW_DAYS);

  return (
    <section
      aria-label="Números do treino"
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3 max-lg:sm:grid-cols-2 sm:gap-4",
        className
      )}
    >
      <StatCard
        label="Constância"
        icon={CalendarCheck}
        value={consistency.trained}
        unit={`de ${consistency.planned} treinos`}
      >
        Últimas {CONSISTENCY_DAYS / 7} semanas. Conta o dia com {MIN_EXERCISES_PER_SESSION} exercícios ou mais.
      </StatCard>
      <WeightStat today={today} workout={workout} />
      <StatCard
        label="Cintura"
        icon={Ruler}
        value={waist ? formatDecimal(waist.last.value, 1) : "—"}
        unit={waist ? "cm" : undefined}
      >
        {waist ? describeChange(waist) : "Registre nas medidas"}
      </StatCard>
      <StatCard
        label="Braço · coxa"
        icon={Dumbbell}
        value={
          arm || thigh
            ? `${arm ? formatDecimal(arm.last.value, 1) : "—"} · ${thigh ? formatDecimal(thigh.last.value, 1) : "—"}`
            : "—"
        }
        unit={arm || thigh ? "cm" : undefined}
      >
        {arm || thigh ? (
          <>
            braço {deltaOrDash(arm)} · coxa {deltaOrDash(thigh)} cm em {MEASURE_WINDOW_DAYS / 7} semanas
          </>
        ) : (
          "Registre nas medidas"
        )}
      </StatCard>
    </section>
  );
}
