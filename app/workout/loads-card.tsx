"use client";

import { memo, useMemo } from "react";
import { TrendingUp } from "lucide-react";

import { cn } from "@/lib/utils";
import { EXERCISE_INDEX } from "@/lib/workout/plan";
import * as workoutService from "@/services/workout.service";
import { Card, CardHeader } from "@/components/ui/card";
import type { Workout } from "@/types/workout";

import { formatDelta, formatKg } from "./format";
import { ProgressList, type ProgressItem } from "./progress-list";

/** Um item por exercício que já tem carga registrada, na ordem do plano e agrupado pela sessão. */
function buildItems(logs: Workout["logs"]): ProgressItem[] {
  return [...EXERCISE_INDEX.entries()].flatMap(([id, { name, session }]) => {
    const points = workoutService.getLoadSeries(logs[id] ?? {});
    const first = points[0];
    const last = points.at(-1);
    if (!first || !last) return [];

    const diff = last.value - first.value;
    return [
      {
        id,
        label: name,
        group: session.tab,
        series: [{ id, label: name, unit: "kg", points }],
        latest: `${formatKg(last.value)}${last.reps !== null ? ` × ${last.reps}` : ""}`,
        change:
          points.length > 1
            ? { text: `${formatDelta(diff)} kg`, tone: diff > 0 ? ("good" as const) : diff < 0 ? ("bad" as const) : ("neutral" as const) }
            : null,
      },
    ];
  });
}

function LoadsCardView({ logs, className }: { logs: Workout["logs"]; className?: string }) {
  const items = useMemo(() => buildItems(logs), [logs]);

  return (
    <Card id="evolucao" className={cn("@container flex flex-col lg:max-h-[48rem]", className)}>
      <CardHeader variant="panel" icon={TrendingUp} title="Cargas" aside="evolução por exercício" />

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
        A linha sobe quando a carga sobe; a repetição ao lado é a feita naquele dia.
      </p>
    </Card>
  );
}

export const LoadsCard = memo(LoadsCardView);
