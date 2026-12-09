"use client";

import { memo, useMemo } from "react";
import { TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { EXERCISE_INDEX } from "@/lib/workout/plan";
import * as workoutService from "@/services/workout.service";
import { estimateOneRepMax, getStrengthSeries } from "@/services/workout-strength.service";
import { Card, CardHeader } from "@/components/ui/card";
import { formatDecimal } from "@/lib/decimal";
import type { Workout } from "@/types/workout";

import { formatDelta } from "./format";
import { ProgressList, type ProgressItem } from "./progress-list";

/** Quantos treinos aparecem na lista de cada exercício. */
const RECENT_SESSIONS = 6;

/**
 * Um item por exercício que já tem carga registrada, na ordem do plano e agrupado pela sessão. O gráfico e a mudança
 * são da força estimada (1RM): subir a carga ou as repetições sobe a linha, e 45 kg × 8 não parece queda de 40 kg × 12.
 */
function buildItems(logs: Workout["logs"]): ProgressItem[] {
  return [...EXERCISE_INDEX.entries()].flatMap(([id, { name, session }]) => {
    const log = logs[id] ?? {};
    const points = getStrengthSeries(log);
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return [];

    const diff = last.value - first.value;
    const sessions = workoutService.getRecentSessions(log, RECENT_SESSIONS);
    return [
      {
        id,
        label: name,
        group: session.tab,
        series: [{ id, label: name, unit: "kg 1RM", points }],
        latest: sessions[0] ? workoutService.describeEntry(sessions[0].entry) : "—",
        change:
          points.length > 1
            ? { text: `${formatDelta(diff)} kg 1RM`, tone: diff > 0 ? ("good" as const) : diff < 0 ? ("bad" as const) : ("neutral" as const) }
            : null,
        recent: sessions.map(({ date, entry }) => ({
          date,
          text: workoutService.describeEntry(entry),
          note: entry.kg && entry.reps ? `1RM ≈ ${formatDecimal(estimateOneRepMax(entry.kg, entry.reps))}` : null,
        })),
      },
    ];
  });
}

function LoadsCardView({ logs, className }: { logs: Workout["logs"]; className?: string }) {
  const items = useMemo(() => buildItems(logs), [logs]);

  return (
    <Card id="evolucao" className={cn("@container flex flex-col lg:max-h-[48rem]", className)}>
      <CardHeader variant="panel" icon={TrendingUp} title="Cargas" aside="força por exercício" />

      {items.length > 0 ? (
        <ProgressList items={items} />
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Registre a carga de um exercício no treino para ver aqui como ela evolui, treino a treino.
          </p>
        </div>
      )}

      <p className="mt-auto pt-4 text-[12px] text-faint">
        O gráfico é a força estimada (1RM, de carga e repetições): sobe quando sobe a carga ou as repetições. É estimativa,
        boa para comparar um treino com o outro, não para saber o seu máximo.
      </p>
    </Card>
  );
}

export const LoadsCard = memo(LoadsCardView);
