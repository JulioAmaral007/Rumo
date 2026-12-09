import { Dumbbell, Ruler, Scale, type LucideIcon } from "lucide-react";

import { formatDecimal, parseDecimal } from "@/lib/decimal";
import { dayMonthLabel, isDateValue } from "@/lib/month";
import * as workoutService from "@/services/workout.service";
import type { MeasureKey, Workout } from "@/types/workout";

import { MEASURES, formatDelta } from "./format";

interface PreviewTileProps {
  icon: LucideIcon;
  label: string;
  /** O que vai no card, já formatado ("78,4 kg"); `null` enquanto a medida não foi digitada. */
  value: string | null;
  /** Quanto mudou desde a medição anterior, se há uma e a medida foi digitada. */
  change: string | null;
}

function PreviewTile({ icon: Icon, label, value, change }: PreviewTileProps) {
  return (
    <div className="min-w-0 rounded-[14px] bg-surface p-3 ring-1 ring-inset ring-line">
      <p className="flex items-center gap-1.5 text-[12px] text-muted">
        <Icon className="h-3.5 w-3.5 flex-none" aria-hidden />
        <span className="truncate">{label}</span>
      </p>
      <p className={value ? "money mt-1 text-[19px] font-semibold text-ink" : "mt-1 text-[19px] text-faint"}>
        {value ?? "—"}
      </p>
      {change && <p className="mt-0.5 text-[11.5px] text-faint">{change}</p>}
    </div>
  );
}

interface TrainingPreviewProps {
  fields: Partial<Record<MeasureKey, string>>;
  measures: Workout["measures"];
  date: string;
  filledCount: number;
  hasHistory: boolean;
}

function typedValue(fields: TrainingPreviewProps["fields"], key: MeasureKey): number | null {
  const value = parseDecimal(fields[key] ?? "");
  return value !== null && Number.isFinite(value) && value > 0 ? value : null;
}

/** "Como fica no treino": o que os cards de Peso, Cintura e Braço · coxa vão mostrar com o que está digitado. Só no `sm` em diante. */
export function TrainingPreview({ fields, measures, date, filledCount, hasHistory }: TrainingPreviewProps) {
  const weight = typedValue(fields, "weight");
  const waist = typedValue(fields, "waist");
  const arm = typedValue(fields, "arm");
  const thigh = typedValue(fields, "thigh");

  function change(key: MeasureKey, unit: string, value: number | null): string | null {
    if (value === null || !isDateValue(date)) return null;
    const before = workoutService.getMeasureBefore(measures, key, date);
    return before ? `${formatDelta(value - before.value)} ${unit} desde ${dayMonthLabel(before.date)}` : null;
  }

  return (
    <section aria-label="Como fica no treino" className="hidden rounded-[20px] bg-sunken p-4 sm:block">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="eyebrow">Como fica no treino</p>
        <p className="text-[12.5px] text-muted">
          {filledCount} de {MEASURES.length} medidas preenchidas
        </p>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        <PreviewTile
          icon={Scale}
          label="Peso"
          value={weight !== null ? `${formatDecimal(weight)} kg` : null}
          change={change("weight", "kg", weight)}
        />
        <PreviewTile
          icon={Ruler}
          label="Cintura"
          value={waist !== null ? `${formatDecimal(waist)} cm` : null}
          change={change("waist", "cm", waist)}
        />
        <PreviewTile
          icon={Dumbbell}
          label="Braço · coxa"
          value={arm !== null || thigh !== null ? `${arm !== null ? formatDecimal(arm) : "—"} · ${thigh !== null ? formatDecimal(thigh) : "—"} cm` : null}
          change={null}
        />
      </div>
      <p className="mt-3 text-[12.5px] text-muted">
        {hasHistory
          ? "Os cards mostram quanto cada medida mudou nas últimas 4 semanas."
          : "Da próxima medição em diante, cada card mostra quanto mudou desde esta."}
      </p>
    </section>
  );
}
