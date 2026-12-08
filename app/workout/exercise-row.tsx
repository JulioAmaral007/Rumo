"use client";

import { memo, useState } from "react";
import { ArrowUp, Check, Timer, TriangleAlert } from "lucide-react";
import { toast } from "sonner";

import { saveLogEntryAction } from "@/actions/workout.actions";
import { FormField } from "@/components/forms/form-field";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDecimal, parseDecimal } from "@/lib/decimal";
import { dayMonthLabel } from "@/lib/month";
import { exerciseIdOf, type PlanExercise, type SessionId } from "@/lib/workout/plan";
import { cn } from "@/lib/utils";
import * as workoutService from "@/services/workout.service";
import type { ExerciseLog } from "@/types/workout";

import { formatKg } from "./format";

interface ExerciseRowProps {
  sessionId: SessionId;
  exercise: PlanExercise;
  /** A posição no treino, de 0. */
  index: number;
  lowerBody: boolean;
  /** Tudo o que já se registrou deste exercício, por data. */
  log: ExerciseLog;
  today: string;
  onRest: (seconds: number) => void;
}

/**
 * Num card largo (`@3xl`) o exercício vira linha de tabela: o que fazer, carga, repetições e descanso. A lista usa as
 * mesmas colunas nos títulos.
 */
export const EXERCISE_COLUMNS = "@3xl:grid-cols-[minmax(0,1fr)_8rem_8rem_8.5rem] @3xl:gap-x-4";

interface Draft {
  kg: string;
  reps: string;
}

/**
 * Um exercício do treino: o que o plano pede, o aquecimento já com os pesos, e os campos de hoje. A carga e as
 * repetições são gravadas quando o campo perde o foco: a cada tecla seriam dezenas de gravações.
 */
function ExerciseRowView({ sessionId, exercise, index, lowerBody, log, today, onRest }: ExerciseRowProps) {
  const id = exerciseIdOf(sessionId, exercise.key);
  const saved = log[today] ?? null;
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);

  const kgText = draft?.kg ?? (saved?.kg != null ? formatDecimal(saved.kg, 2) : "");
  const repsText = draft?.reps ?? (saved?.reps != null ? String(saved.reps) : "");
  const isDone = saved !== null && draft === null;

  // O aquecimento acompanha o que se digita: o peso aparece antes de salvar.
  const typedKg = parseDecimal(kgText);
  const workKg = typedKg && typedKg > 0 ? typedKg : workoutService.getWorkKg(log, today);
  const warmup = exercise.warmup.none
    ? exercise.warmup.text
    : workoutService.withWarmupWeights(exercise.warmup.text, workKg);
  const previous = workoutService.getPrevious(log, today);
  const hint = workoutService.getLoadHint(log, workoutService.topOfRange(exercise.reps), lowerBody, today);

  function edit(field: keyof Draft, value: string) {
    setDraft({ kg: kgText, reps: repsText, [field]: value });
    setError(null);
  }

  async function commit() {
    if (!draft) return;
    const kg = parseDecimal(draft.kg);
    const reps = parseDecimal(draft.reps);
    if (Number.isNaN(kg) || Number.isNaN(reps) || (reps !== null && !Number.isInteger(reps))) {
      setError("Use só números: carga como 42,5 e repetições inteiras.");
      return;
    }
    if (kg === (saved?.kg ?? null) && reps === (saved?.reps ?? null)) {
      setDraft(null);
      return;
    }

    const result = await saveLogEntryAction({ exercise: id, date: today, kg, reps });
    if (result.error) {
      // O componente pode ter saído da tela antes da resposta: o aviso não depende dele.
      toast.error(result.error);
      setError(result.error);
      return;
    }
    setDraft(null);
  }

  return (
    <li className="@container border-t border-line py-5 first:border-t-0 first:pt-0 last:pb-0">
      <div className="flex gap-3.5 @md:gap-5">
        <span
          aria-hidden
          className={cn(
            "display mt-0.5 flex h-8 w-8 flex-none items-center justify-center rounded-full text-[13px] transition-colors",
            isDone ? "bg-lime text-on-lime" : "bg-sunken text-faint"
          )}
        >
          {isDone ? <Check className="h-4 w-4" strokeWidth={2.4} /> : String(index + 1).padStart(2, "0")}
        </span>

        <div className={cn("min-w-0 flex-1 @3xl:grid @3xl:items-start", EXERCISE_COLUMNS)}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h3 className="text-[16px] font-semibold leading-snug text-ink">{exercise.name}</h3>
              <Badge>{exercise.rir}</Badge>
              {exercise.flag && (
                <Badge tone="bad">
                  <TriangleAlert className="h-3.5 w-3.5" aria-hidden /> Pedir liberação
                </Badge>
              )}
            </div>

            <p className="mt-1.5 flex items-baseline gap-x-2 text-[13px] text-muted">
              <span className="display text-[26px] leading-none text-ink">{exercise.sets}</span> séries válidas
              <span aria-hidden>·</span>
              <span className="display text-[26px] leading-none text-ink">{exercise.reps}</span> reps
            </p>

            <p className={cn("mt-2.5 text-[13px]", exercise.warmup.none ? "text-faint" : "text-muted")}>
              <span className="eyebrow mr-2">Aquec.</span>
              {warmup}
            </p>

            {exercise.note && (
              <p className={cn("mt-2 text-[13px]", exercise.flag ? "text-bad" : "text-muted")}>{exercise.note}</p>
            )}

            {previous && (
              <p className="mt-2 text-[13px] text-muted">
                anterior ·{" "}
                <strong className="money font-semibold text-ink">{workoutService.describeEntry(previous.entry)}</strong> ·{" "}
                {dayMonthLabel(previous.date)}
              </p>
            )}
          </div>

          {/* Na tabela, os campos entram nas colunas dela e os rótulos ficam só para o leitor de tela. */}
          <div className="mt-4 grid grid-cols-2 gap-2.5 @md:grid-cols-[8.5rem_8.5rem_auto] @md:items-end @3xl:contents @3xl:[&_label]:sr-only">
            <FormField label="Carga · kg" htmlFor={`kg-${id}`}>
              <Input
                id={`kg-${id}`}
                inputMode="decimal"
                autoComplete="off"
                placeholder="kg"
                value={kgText}
                onChange={(event) => edit("kg", event.target.value)}
                onBlur={() => void commit()}
                onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                aria-invalid={error !== null}
              />
            </FormField>
            <FormField label="Repetições" htmlFor={`reps-${id}`}>
              <Input
                id={`reps-${id}`}
                inputMode="numeric"
                autoComplete="off"
                placeholder="reps"
                value={repsText}
                onChange={(event) => edit("reps", event.target.value)}
                onBlur={() => void commit()}
                onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
                aria-invalid={error !== null}
              />
            </FormField>
            <Button
              variant="outline"
              onClick={() => onRest(exercise.restSeconds)}
              aria-label={`Descansar ${exercise.restLabel}`}
              className="col-span-2 @md:col-span-1"
            >
              <Timer className="h-4 w-4" /> {exercise.restLabel}
            </Button>
          </div>

          {error && (
            <p role="alert" className="mt-2 text-[12.5px] text-bad @3xl:col-span-full">
              {error}
            </p>
          )}

          {hint && (
            <p className="mt-2.5 flex items-start gap-2 rounded-[14px] bg-lime-soft px-3.5 py-2.5 text-[13px] text-ink ring-1 ring-inset ring-lime-line @3xl:col-span-full">
              <ArrowUp className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
              <span>
                Topo da faixa: {hint.reps} reps com {formatKg(hint.kg)}. Se foi em todas as séries, no RIR certo, suba
                para{" "}
                <strong className="money font-semibold">
                  {hint.from === hint.to ? formatDecimal(hint.from) : `${formatDecimal(hint.from)}–${formatDecimal(hint.to)}`}{" "}
                  kg
                </strong>
                {hint.isToday ? " na próxima sessão." : "."}
              </span>
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export const ExerciseRow = memo(ExerciseRowView);
