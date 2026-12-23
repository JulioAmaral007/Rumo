"use client";

import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";

import * as workoutService from "@/services/workout.service";
import { countWeekDays, getSheetSets } from "@/services/workout-plan.service";
import { getSession, type SessionId } from "@/lib/workout/plan";
import { MAX_EXERCISE_NAME } from "@/schemas/workout.schema";
import type { SheetExercise, WorkoutPlan } from "@/types/workout";

const EDIT_BUTTON =
  "grid h-11 w-11 flex-none cursor-pointer place-items-center rounded-[12px] bg-raised text-ink transition-colors hover:bg-track disabled:cursor-default disabled:opacity-40";

interface PlanColumnProps {
  session: SessionId;
  plan: WorkoutPlan;
  sheet: readonly SheetExercise[];
  isEditing: boolean;
  onChangeSets: (session: SessionId, id: string, delta: number) => void;
  onRemove: (session: SessionId, id: string) => void;
  /** Devolve a mensagem de erro, ou `null` quando o exercício entrou. */
  onAdd: (session: SessionId, name: string) => string | null;
}

/** Uma ficha: os exercícios e, editando, o número de séries, tirar e acrescentar. */
export function PlanColumn({ session, plan, sheet, isEditing, onChangeSets, onRemove, onAdd }: PlanColumnProps) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const tab = getSession(session).tab;
  const days = countWeekDays(plan, session);

  function add() {
    const problem = onAdd(session, name);
    setError(problem);
    if (!problem) setName("");
  }

  return (
    <div className="flex min-w-0 flex-col">
      <h3 className="text-[19px] font-bold tracking-[-0.03em] text-ink sm:text-[20px]">{tab}</h3>
      <p className="pb-3.5 text-[14px] text-muted">
        {sheet.length} {sheet.length === 1 ? "exercício" : "exercícios"}, {getSheetSets(sheet)} séries
        <br />
        {days === 0 ? "fora da semana" : `${days} ${days === 1 ? "vez" : "vezes"} por semana`}
      </p>
      <ul>
        {sheet.map((exercise) => (
          <li key={exercise.id} className="flex min-h-[60px] flex-wrap items-center justify-between gap-2 border-t border-line py-2">
            <span className="flex min-w-32 flex-1 flex-col text-[15px] leading-[1.3] font-medium text-ink">
              {exercise.name}
              <span className="text-[13px] font-normal text-muted">
                {exercise.sets} × {workoutService.bottomOfRange(exercise.reps)} a {workoutService.topOfRange(exercise.reps)}
              </span>
            </span>
            {isEditing && (
              <span className="flex flex-none gap-1">
                <button type="button" onClick={() => onChangeSets(session, exercise.id, -1)} aria-label={`Tirar uma série de ${exercise.name}`} className={EDIT_BUTTON}>
                  <Minus className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                </button>
                <button type="button" onClick={() => onChangeSets(session, exercise.id, 1)} aria-label={`Pôr uma série em ${exercise.name}`} className={EDIT_BUTTON}>
                  <Plus className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                </button>
                <button
                  type="button"
                  disabled={sheet.length <= 1}
                  onClick={() => onRemove(session, exercise.id)}
                  aria-label={`Tirar ${exercise.name} da ficha`}
                  className={EDIT_BUTTON}
                >
                  <X className="h-4 w-4" strokeWidth={2.4} aria-hidden />
                </button>
              </span>
            )}
          </li>
        ))}
      </ul>
      {isEditing && (
        <form
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            add();
          }}
          className="border-t border-line pt-3"
        >
          <div className="flex gap-1.5">
            <input
              type="text"
              value={name}
              maxLength={MAX_EXERCISE_NAME}
              onChange={(event) => {
                setName(event.target.value);
                setError(null);
              }}
              placeholder="Novo exercício"
              aria-label={`Novo exercício em ${tab}`}
              className="h-12 w-full min-w-0 flex-1 rounded-[14px] border-[1.5px] border-faint bg-surface px-3.5 text-[16px] text-ink placeholder:text-faint"
            />
            <button type="submit" aria-label={`Adicionar exercício em ${tab}`} className={`${EDIT_BUTTON} h-12 w-12`}>
              <Plus className="h-[22px] w-[22px]" strokeWidth={2.4} aria-hidden />
            </button>
          </div>
          {error && (
            <p role="alert" className="mt-1.5 text-[13px] text-bad">
              {error}
            </p>
          )}
        </form>
      )}
    </div>
  );
}
