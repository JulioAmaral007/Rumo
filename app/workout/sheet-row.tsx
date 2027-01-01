import { memo } from "react";

import { cn } from "@/lib/utils";
import * as workoutService from "@/services/workout.service";
import type { ProgressAdvice, SheetExercise, WorkoutLogEntry } from "@/types/workout";

/** As quatro colunas da tabela, a partir de um card largo; antes disso, nome e carga, com as séries embaixo. */
export const SHEET_COLUMNS =
  "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 px-3.5 @xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1.15fr)_84px_minmax(100px,auto)]";

export interface SheetLine {
  exercise: SheetExercise;
  /** O que já foi anotado no dia na tela. */
  entry: WorkoutLogEntry | undefined;
  /** O treino anterior, escrito ("27,5 kg × 10, 10"), ou `null` sem nenhum. */
  previous: string | null;
  advice: ProgressAdvice | null;
}

interface SheetRowProps {
  line: SheetLine;
  isSelected: boolean;
  onSelect: (id: string) => void;
}

/** A carga do dia (a última série anotada ou a sugerida) e a palavra que a explica. */
function describeLoad({ exercise, entry, advice }: SheetLine): { load: string; status: string; isRaise: boolean } {
  const logged = entry?.sets ?? [];
  if (logged.length > 0) {
    const last = logged[logged.length - 1];
    return { load: workoutService.describeKg(last.kg), status: `${logged.length} de ${exercise.sets}`, isRaise: false };
  }
  if (!advice) return { load: "escolher", status: "", isRaise: false };
  const isRaise = advice.kind === "raise";
  return {
    load: workoutService.describeKg(advice.kind === "stalled" ? advice.last.kg : advice.kg),
    status: isRaise ? "subir" : "repetir",
    isRaise,
  };
}

export const SheetRow = memo(function SheetRow({ line, isSelected, onSelect }: SheetRowProps) {
  const { exercise, entry, previous } = line;
  const { load, status, isRaise } = describeLoad(line);
  const done = entry?.sets.length ?? 0;
  const [bottom, top] = [workoutService.bottomOfRange(exercise.reps), workoutService.topOfRange(exercise.reps)];

  return (
    <li className="lg:max-h-[88px] lg:flex-[1_0_auto]">
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelect(exercise.id)}
        className={cn(
          SHEET_COLUMNS,
          "h-full min-h-[60px] w-full cursor-pointer rounded-[16px] py-2 text-left transition-colors",
          isSelected ? "bg-raised" : "hover:bg-sunken"
        )}
      >
        <span className="flex min-w-0 flex-col">
          <span className="text-[15px] font-bold text-ink sm:text-[15px]">{exercise.name}</span>
          <span className="text-[13px] text-muted sm:text-[14px]">
            {exercise.sets} × {bottom} a {top}
            {exercise.flag && <span className="font-medium text-bad"> · confirmar com o fisio</span>}
          </span>
        </span>
        <span className="hidden text-[14px] text-muted @xl:block">{previous ?? "sem registro"}</span>
        <span className="flex flex-col text-right">
          <span className={cn("text-[15px] font-bold sm:text-[15px]", isRaise ? "text-good" : "text-ink")}>{load}</span>
          <span className="text-[13px] text-muted">{status}</span>
        </span>
        <span aria-hidden className="col-span-2 flex gap-1 @xl:col-span-1">
          {Array.from({ length: Math.max(exercise.sets, done) }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-2.5 flex-1 rounded-[4px] @xl:h-[22px] @xl:w-[22px] @xl:flex-none @xl:rounded-[7px]",
                index < done ? "bg-good" : "bg-ink/15"
              )}
            />
          ))}
        </span>
      </button>
    </li>
  );
});
