"use client";

import { memo, useState } from "react";
import { ChevronDown, TriangleAlert, ClipboardPen } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { MAX_LOGGED_SETS, MAX_NOTE_LENGTH } from "@/schemas/workout.schema";
import * as workoutService from "@/services/workout.service";
import type { WorkoutSet } from "@/types/workout";

import { RestCountdown, startRest, type Rest } from "./rest-countdown";
import { SetForm } from "./set-form";
import type { SheetLine } from "./sheet-row";

interface SetCardProps {
  /** O nome da ficha e a posição do exercício nela. */
  sheetName: string;
  position: number;
  total: number;
  line: SheetLine;
  /** O dia que recebe o registro. */
  date: string;
  nextName: string | null;
  onNext: () => void;
  onSave: (exerciseId: string, sets: WorkoutSet[], note: string | null) => void;
  className?: string;
}

/** O bloco de anotar: uma série por vez, o descanso em seguida e a anotação do exercício. */
export const SetCard = memo(function SetCard({
  sheetName,
  position,
  total,
  line,
  date,
  nextName,
  onNext,
  onSave,
  className,
}: SetCardProps) {
  const [rest, setRest] = useState<Rest | null>(null);
  const { exercise, entry, previous, advice } = line;
  const logged = entry?.sets ?? [];
  const note = entry?.note ?? null;

  function log(set: WorkoutSet) {
    if (logged.length >= MAX_LOGGED_SETS) return;
    onSave(exercise.id, [...logged, set], note);
    setRest((current) => startRest(exercise.restSeconds, current));
  }

  function removeLast() {
    onSave(exercise.id, logged.slice(0, -1), note);
    setRest(null);
  }

  return (
    <Card id="anotar" className={cn("lime-scope @container flex flex-col gap-4 bg-lime text-ink", className)}>
      <div className="flex flex-col gap-2">
        <p className="text-[15px] font-medium">
          {sheetName}, exercício {position} de {total}
        </p>
        <h2 className="flex items-start gap-2.5 text-[23px] leading-[1.1] font-bold tracking-[-0.03em] sm:text-[26px]">
          <ClipboardPen className="mt-[0.08em] h-6 w-6 flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">{exercise.name}</span>
        </h2>
        {exercise.flag && (
          <p className="flex items-center gap-2 self-start rounded-full bg-ink px-3.5 py-1.5 text-[12.5px] font-semibold text-on-ink">
            <TriangleAlert className="h-4 w-4 flex-none" aria-hidden />
            Confirmar com o fisioterapeuta
          </p>
        )}
      </div>

      <SetForm
        key={`${exercise.id}|${date}|${logged.length}`}
        exercise={exercise}
        logged={logged}
        advice={advice}
        previous={previous}
        nextName={nextName}
        onNext={onNext}
        onLog={log}
      />

      <div className="flex min-h-12 flex-col justify-center">
        {rest ? (
          <RestCountdown key={rest.id} rest={rest} onStop={() => setRest(null)} />
        ) : (
          <p className="text-[14px]">Descanso de {exercise.restLabel} depois de cada série.</p>
        )}
      </div>

      <div className="mt-auto flex flex-col gap-3 border-t border-ink/20 pt-4">
        {logged.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <ul className="contents">
              {logged.map((set, index) => (
                <li key={index} className="rounded-full bg-surface/60 px-3.5 py-2 text-[14px] font-bold">
                  {workoutService.describeSet(set)}
                </li>
              ))}
            </ul>
            <button
              type="button"
              onClick={removeLast}
              className="min-h-11 cursor-pointer text-[14px] font-semibold underline underline-offset-[3px]"
            >
              Apagar última
            </button>
          </div>
        )}
        <input
          key={`${exercise.id}|${date}`}
          type="text"
          aria-label="Anotação do exercício"
          placeholder="Anotação: ajuste do banco, dor, pegada"
          defaultValue={note ?? ""}
          maxLength={MAX_NOTE_LENGTH}
          onBlur={(event) => {
            const next = event.target.value.trim() || null;
            if (next !== note) onSave(exercise.id, [...logged], next);
          }}
          className="h-[52px] w-full rounded-[16px] border-[1.5px] border-ink/35 bg-surface/60 px-4 text-[16px] placeholder:text-ink/70"
        />
        {exercise.note && (
          <details className="group">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-[14px] font-semibold [&::-webkit-details-marker]:hidden">
              Como fazer
              <ChevronDown className="h-4 w-4 flex-none transition-transform group-open:rotate-180" aria-hidden />
            </summary>
            <p className="pb-1 text-[13px]">{exercise.note}</p>
          </details>
        )}
      </div>
    </Card>
  );
});
