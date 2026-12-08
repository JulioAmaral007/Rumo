"use client";

import { memo } from "react";
import { Dumbbell, TriangleAlert } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { totalSets, type PlanAside, type PlanSession, exerciseIdOf } from "@/lib/workout/plan";
import * as workoutService from "@/services/workout.service";
import type { Workout } from "@/types/workout";

import { EXERCISE_COLUMNS, ExerciseRow } from "./exercise-row";

function Aside({ aside }: { aside: PlanAside }) {
  const isCaution = aside.tone === "caution";
  return (
    <div
      className={cn(
        "mt-6 rounded-[20px] px-[18px] py-4 text-[13px] text-muted",
        isCaution ? "border border-bad/40" : "bg-sunken"
      )}
    >
      <h3 className={cn("flex items-center gap-2 text-[14px] font-semibold", isCaution ? "text-bad" : "text-ink")}>
        {isCaution && <TriangleAlert className="h-4 w-4" aria-hidden />}
        {aside.title}
      </h3>
      {aside.paragraphs.map((paragraph) => (
        <p key={paragraph.text} className="mt-2">
          {paragraph.lead && <strong className="font-semibold text-ink">{paragraph.lead} </strong>}
          {paragraph.text}
        </p>
      ))}
      {aside.list.length > 0 && (
        <ol className="mt-2 list-decimal space-y-1 pl-5">
          {aside.list.map((item) => (
            <li key={item.text}>
              {item.text} <em className="text-faint not-italic">— {item.hint}</em>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

interface SessionCardProps {
  session: PlanSession;
  workout: Workout;
  today: string;
  onRest: (seconds: number) => void;
  className?: string;
}

/** A sessão escolhida: aquecimento geral, cada exercício com os campos de hoje e as observações do dia. */
function SessionCardView({ session, workout, today, onRest, className }: SessionCardProps) {
  return (
    <Card id="treino" className={cn("@container", className)}>
      <CardHeader
        variant="panel"
        icon={Dumbbell}
        title="Exercícios"
        aside={`${session.title} · ${session.days} · ${totalSets(session)} séries válidas`}
      />

      {session.warmup && (
        <p className="mb-5 rounded-[14px] bg-sunken px-4 py-3.5 text-[13px] text-muted">
          <strong className="font-semibold text-ink">Aquecimento</strong> — {session.warmup}
        </p>
      )}

      {/* O recuo é o da bolinha do número, para os títulos caírem sobre as colunas. */}
      <div
        aria-hidden
        className={cn(
          "hidden border-b border-line py-2.5 pl-[52px] text-[12px] font-semibold uppercase tracking-[0.06em] text-muted @3xl:grid",
          EXERCISE_COLUMNS
        )}
      >
        <span>Exercício</span>
        <span>Carga · kg</span>
        <span>Repetições</span>
        <span className="text-center">Descanso</span>
      </div>

      <ol className="@3xl:[&>li:first-child]:pt-5">
        {session.exercises.map((exercise, index) => (
          <ExerciseRow
            key={exercise.key}
            sessionId={session.id}
            exercise={exercise}
            index={index}
            lowerBody={session.lowerBody}
            log={workoutService.getExerciseLog(workout, exerciseIdOf(session.id, exercise.key))}
            today={today}
            onRest={onRest}
          />
        ))}
      </ol>

      {session.aside && <Aside aside={session.aside} />}

      <p className="mt-6 text-[12px] text-faint">
        A carga e as repetições são da série válida (RIR 0–3), e entram no dia de hoje. O aquecimento fica de fora.
      </p>
    </Card>
  );
}

export const SessionCard = memo(SessionCardView);
