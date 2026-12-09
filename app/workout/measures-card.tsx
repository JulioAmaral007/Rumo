"use client";

import { memo, useMemo } from "react";
import { Plus, Ruler } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { formatDecimal } from "@/lib/decimal";
import { cn } from "@/lib/utils";
import * as workoutService from "@/services/workout.service";
import type { MeasureKey, SeriesPoint, Workout } from "@/types/workout";

import { MEASURES, formatDelta } from "./format";
import { ProgressList, type ProgressItem } from "./progress-list";

/** Braço e panturrilha andam juntos num físico proporcional: um gráfico, uma linha para cada. */
const PAIR: readonly [MeasureKey, MeasureKey] = ["arm", "calf"];

function change(points: SeriesPoint[], unit: string): ProgressItem["change"] {
  const first = points[0];
  const last = points.at(-1);
  // Se a medida subir é bom ou ruim depende de qual é: o sinal vai sem cor.
  return first && last && points.length > 1 ? { text: `${formatDelta(last.value - first.value)} ${unit}`, tone: "neutral" } : null;
}

function buildItems(measures: Workout["measures"]): ProgressItem[] {
  const info = new Map(MEASURES.map((item) => [item.key, item]));
  const items: ProgressItem[] = [];

  for (const { key, label, unit } of MEASURES) {
    const points = workoutService.getMeasureSeries(measures, key);
    if (points.length === 0) continue;

    if (key === PAIR[1] && items.some((item) => item.id === PAIR[0])) continue;
    if (key === PAIR[0]) {
      const calf = workoutService.getMeasureSeries(measures, PAIR[1]);
      if (calf.length > 0) {
        const calfInfo = info.get(PAIR[1]);
        const last = points[points.length - 1];
        const calfLast = calf[calf.length - 1];
        items.push({
          id: key,
          label: `${label} × ${calfInfo?.label.toLowerCase() ?? ""}`,
          group: null,
          series: [
            { id: key, label, unit, points },
            { id: PAIR[1], label: calfInfo?.label ?? "", unit, points: calf },
          ],
          latest: `${formatDecimal(last.value, 1)} · ${formatDecimal(calfLast.value, 1)} ${unit}`,
          change: null,
        });
        continue;
      }
    }

    const last = points[points.length - 1];
    items.push({
      id: key,
      label,
      group: null,
      series: [{ id: key, label, unit, points }],
      latest: `${formatDecimal(last.value, 1)} ${unit}`,
      change: change(points, unit),
    });
  }
  return items;
}

interface MeasuresCardProps {
  measures: Workout["measures"];
  onAdd: () => void;
  className?: string;
}

function MeasuresCardView({ measures, onAdd, className }: MeasuresCardProps) {
  const items = useMemo(() => buildItems(measures), [measures]);

  return (
    <Card id="medidas" className={cn("@container flex flex-col lg:max-h-[48rem]", className)}>
      <CardHeader variant="panel" icon={Ruler} title="Medidas" aside="corpo · peso e cm">
        <Button variant="outline" size="sm" onClick={onAdd}>
          <Plus className="h-4 w-4" /> Registrar
        </Button>
      </CardHeader>

      {items.length > 0 ? (
        <ProgressList items={items} />
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Registre o peso e as medidas em dias diferentes para ver a evolução. Um dia só não faz uma linha.
          </p>
        </div>
      )}

      <p className="mt-auto pt-4 text-[12px] text-faint">
        Mesmo horário, de preferência em jejum e pela manhã. Fita na pele, sem apertar, braço relaxado. Ganhando massa, a
        cintura não deve subir mais rápido que o braço e a coxa.
      </p>
    </Card>
  );
}

export const MeasuresCard = memo(MeasuresCardView);
