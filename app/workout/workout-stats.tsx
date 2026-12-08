import { History, ListChecks, Ruler, Scale } from "lucide-react";

import { StatCard } from "@/components/ui/stat-card";
import { formatDecimal } from "@/lib/decimal";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { totalSets, type PlanSession } from "@/lib/workout/plan";
import * as workoutService from "@/services/workout.service";
import type { MeasureKey, Workout } from "@/types/workout";

import { formatDelta } from "./format";

interface WorkoutStatsProps {
  today: string;
  session: PlanSession;
  workout: Workout;
  className?: string;
}

/** Uma medida do corpo: a mais recente e quanto mudou desde a primeira. */
function MeasureStat({
  measures,
  measure,
  label,
  unit,
  icon,
}: {
  measures: Workout["measures"];
  measure: MeasureKey;
  label: string;
  unit: "kg" | "cm";
  icon: typeof Scale;
}) {
  const points = workoutService.getMeasureSeries(measures, measure);
  const first = points[0];
  const last = points.at(-1);

  return (
    <StatCard label={label} icon={icon} value={last ? formatDecimal(last.value, 1) : "—"} unit={last ? unit : undefined}>
      {!first || !last
        ? "Registre nas medidas"
        : points.length > 1
          ? `${formatDelta(last.value - first.value)} ${unit} desde ${dayMonthLabel(first.date)}`
          : `Registrado em ${dayMonthLabel(last.date)}`}
    </StatCard>
  );
}

/** Os quatro números, cada um num card: o tamanho da sessão, o último treino e o corpo. */
export function WorkoutStats({ today, session, workout, className }: WorkoutStatsProps) {
  const [last] = workoutService.getHistory(workout, 1);

  return (
    <section
      aria-label="Números do treino"
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3 max-lg:sm:grid-cols-2 sm:gap-4",
        className
      )}
    >
      <StatCard label="Séries válidas na sessão" icon={ListChecks} value={totalSets(session)}>
        em {session.exercises.length} exercícios
      </StatCard>
      <StatCard
        label="Último treino"
        icon={History}
        value={!last ? "—" : last.date === today ? "Hoje" : dayMonthLabel(last.date)}
      >
        {last ? last.session : "Nenhum registro ainda"}
      </StatCard>
      <MeasureStat measures={workout.measures} measure="weight" label="Peso" unit="kg" icon={Scale} />
      <MeasureStat measures={workout.measures} measure="waist" label="Cintura" unit="cm" icon={Ruler} />
    </section>
  );
}
