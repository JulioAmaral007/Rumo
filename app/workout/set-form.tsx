"use client";

import { useState } from "react";
import { Minus, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { formatDecimal, parseDecimal } from "@/lib/decimal";
import { describeWarmup } from "@/services/workout-strength.service";
import * as workoutService from "@/services/workout.service";
import type { ProgressAdvice, SheetExercise, WorkoutSet } from "@/types/workout";

const MAX_VALUE = 1000;

interface StepperProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  inputMode: "decimal" | "numeric";
  onType: (value: string) => void;
  onStep: (direction: -1 | 1) => void;
}

const STEP_BUTTON =
  "grid h-12 w-12 flex-none cursor-pointer place-items-center rounded-[18px] bg-ink/15 transition-colors hover:bg-ink/25 @xs:h-14 @xs:w-14";

/** Um número grande com − e +, para acertar com o polegar entre uma série e outra. */
function Stepper({ id, label, hint, value, inputMode, onType, onStep }: StepperProps) {
  return (
    <div className="flex items-center justify-between gap-3">
      <label htmlFor={id} className="flex min-w-0 flex-col text-[15px] font-semibold">
        {label}
        <span className="text-[13px] font-normal">{hint}</span>
      </label>
      <div className="flex items-center gap-1">
        <button type="button" onClick={() => onStep(-1)} aria-label={`Menos ${label.toLowerCase()}`} className={STEP_BUTTON}>
          <Minus className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden />
        </button>
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          placeholder="0"
          value={value}
          onChange={(event) =>
            onType(event.target.value.replace(inputMode === "numeric" ? /\D/g : /[^\d.,]/g, ""))
          }
          className="h-14 w-16 rounded-[18px] bg-transparent text-center text-[25px] font-bold tracking-[-0.04em] placeholder:text-ink/40 @xs:w-[84px] @xs:text-[28px] @sm:w-24 @sm:text-[31px]"
        />
        <button type="button" onClick={() => onStep(1)} aria-label={`Mais ${label.toLowerCase()}`} className={STEP_BUTTON}>
          <Plus className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden />
        </button>
      </div>
    </div>
  );
}

/** A frase que diz o que fazer neste exercício hoje. */
function describeAdvice(advice: ProgressAdvice | null, exercise: SheetExercise): string {
  const bottom = workoutService.bottomOfRange(exercise.reps);
  const rir = exercise.rir.replace("RIR ", "").replace("–", " a ");
  if (!advice) return `Primeira vez. Escolha uma carga que dê para ${bottom} repetições, sobrando ${rir}.`;
  const { kg, reps } = advice.last;
  if (advice.kind === "raise") {
    const done = `Você fechou ${reps.length} × ${workoutService.topOfRange(exercise.reps)}`;
    return kg
      ? `Suba para ${workoutService.describeKg(advice.kg)}. ${done} com ${workoutService.describeKg(kg)}.`
      : `${done}: ponha ${workoutService.describeKg(advice.kg)}.`;
  }
  if (advice.kind === "stalled") {
    return `${advice.sessions} treinos sem passar do melhor: confira sono, comida e adesão antes de mexer.`;
  }
  return reps.length > 0
    ? `Repita ${workoutService.describeKg(kg)} e tente passar de ${reps.join(", ")}.`
    : `Repita ${workoutService.describeKg(kg)}.`;
}

interface SetFormProps {
  exercise: SheetExercise;
  /** As séries já anotadas no dia. */
  logged: readonly WorkoutSet[];
  advice: ProgressAdvice | null;
  /** O treino anterior, escrito. */
  previous: string | null;
  /** O nome do próximo exercício sem todas as séries; `null` com a ficha completa. */
  nextName: string | null;
  onNext: () => void;
  onLog: (set: WorkoutSet) => void;
}

/** A carga e as repetições da próxima série. Quem usa dá uma `key` por série: os campos recomeçam a cada uma. */
export function SetForm({ exercise, logged, advice, previous, nextName, onNext, onLog }: SetFormProps) {
  const [draft, setDraft] = useState<{ kg?: string; reps?: string }>({});
  const [error, setError] = useState<string | null>(null);

  const last = logged.at(-1);
  const suggestedKg = last ? last.kg : advice ? (advice.kind === "stalled" ? advice.last.kg : advice.kg) : null;
  const suggestedReps =
    (advice?.kind === "hold" ? advice.last.reps[logged.length] : undefined) ??
    workoutService.bottomOfRange(exercise.reps);
  const kg = draft.kg ?? (suggestedKg === null ? "" : formatDecimal(suggestedKg, 2));
  const reps = draft.reps ?? String(suggestedReps);
  const isComplete = logged.length >= exercise.sets;

  function type(next: { kg?: string; reps?: string }) {
    setDraft({ ...draft, ...next });
    setError(null);
  }

  function submit() {
    if (isComplete) {
      onNext();
      return;
    }
    const load = parseDecimal(kg);
    const count = Number(reps);
    if (load === null || !(load >= 0 && load <= MAX_VALUE) || !(count > 0 && count <= MAX_VALUE)) {
      setError("Digite a carga (0 se for sem peso) e as repetições.");
      return;
    }
    onLog({ kg: load, reps: Math.round(count) });
  }

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className="flex flex-col gap-4"
    >
      <p className="text-[15px] font-semibold text-pretty sm:text-[16px]">{describeAdvice(advice, exercise)}</p>
      <p className="-mt-2.5 text-[14px]">
        {logged.length > 0 && previous
          ? `Da última vez: ${previous}.`
          : describeWarmup(exercise, parseDecimal(kg) ?? null)}
      </p>
      <Stepper
        id="set-kg"
        label="Carga"
        hint="em kg"
        value={kg}
        inputMode="decimal"
        onType={(value) => type({ kg: value })}
        onStep={(direction) =>
          type({ kg: formatDecimal(Math.max(0, (parseDecimal(kg) || 0) + direction * exercise.step), 2) })
        }
      />
      <Stepper
        id="set-reps"
        label="Repetições"
        hint={`${workoutService.bottomOfRange(exercise.reps)} a ${workoutService.topOfRange(exercise.reps)}, sobrando ${exercise.rir.replace("RIR ", "").replace("–", " a ")}`}
        value={reps}
        inputMode="numeric"
        onType={(value) => type({ reps: value })}
        onStep={(direction) => type({ reps: String(Math.max(1, (Number(reps) || 0) + direction)) })}
      />
      <Button type="submit" variant="ink" disabled={isComplete && !nextName} className="min-h-16 w-full rounded-[20px] text-[16px] font-bold whitespace-normal">
        {isComplete
          ? nextName
            ? `Próximo: ${nextName}`
            : "Treino completo"
          : `Anotar série ${logged.length + 1} de ${exercise.sets}`}
      </Button>
      {error && (
        <p role="alert" className="text-[14px] font-semibold">
          {error}
        </p>
      )}
    </form>
  );
}
