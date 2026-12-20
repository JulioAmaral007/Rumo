"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, getBoardStyle } from "@/lib/board";
import { todayDateValue, weekdayOfDate } from "@/lib/month";
import { WEEK_PLAN, exerciseIdOf, getSession } from "@/lib/workout/plan";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import * as overviewService from "@/services/overview.service";
import * as workoutService from "@/services/workout.service";

import { DataError } from "../_dashboard/data-status";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useStoredData } from "../_dashboard/use-stored-data";
import { WORKOUT_BOARD } from "./board-layout";
import { GuideCard } from "./guide-card";
import { MeasuresForm, preloadWorkoutForms } from "./lazy-forms";
import { LoadsCard } from "./loads-card";
import { MeasuresCard } from "./measures-card";
import { MuscleVolumeCard } from "./muscle-volume-card";
import { PostureCard } from "./posture-card";
import { RecordsCard } from "./records-card";
import { RestTimer, type RestRequest } from "./rest-timer";
import { SessionCard } from "./session-card";
import { TrainingCard } from "./training-card";
import { WeekCard } from "./week-card";
import { WorkoutHeader } from "./workout-header";
import { WorkoutHero } from "./workout-hero";
import { WorkoutSkeleton } from "./workout-skeleton";
import { WorkoutStats } from "./workout-stats";

/** A sessão que abre: a do dia. No fim de semana, a próxima, que é a de segunda. */
function initialWeekday(today: string): number {
  const weekday = weekdayOfDate(today);
  return WEEK_PLAN.some((day) => day.weekday === weekday) ? weekday : 1;
}

export function WorkoutView() {
  const state = useStoredData();
  const today = todayDateValue();
  const stored = state.status === "ready" ? state : null;
  const workout = stored?.workout ?? EMPTY_WORKOUT;

  const [selectedWeekday, setSelectedWeekday] = useState(() => initialWeekday(today));
  // O dia de um treino já passado desta semana, escolhido na semana; `null` é hoje. Um dia que ainda não chegou não
  // aceita registro: o que se digita nele entra em hoje, como sempre.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const [isEditingMeasures, setIsEditingMeasures] = useState(false);
  const [rest, setRest] = useState<RestRequest | null>(null);
  // O que fica abaixo da sessão entra depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);
  useEffect(() => {
    if (showRest) preloadWorkoutForms();
  }, [showRest]);

  const session = getSession(WEEK_PLAN.find((day) => day.weekday === selectedWeekday)?.session ?? "cp");
  const weekDates = useMemo(() => workoutService.getWeekDates(today), [today]);
  const trainedDates = useMemo(() => workoutService.getTrainedDates(workout), [workout]);
  const weekProgress = useMemo(() => workoutService.getWeekProgress(workout, weekDates), [workout, weekDates]);
  // "Treino e trabalho": as semanas de treino contra as horas lançadas no painel.
  const income = stored?.income;
  const trainingLink = useMemo(
    () => (income ? overviewService.getTrainingLink(workout, income, today) : null),
    [workout, income, today]
  );
  const logDate = pickedDate ?? today;
  const loggedOnDate = useMemo(
    () => session.exercises.map((exercise) => workout.logs[exerciseIdOf(session.id, exercise.key)]?.[logDate] !== undefined),
    [session, workout.logs, logDate]
  );

  const selectDay = useCallback(
    (weekday: number, date: string) => {
      setSelectedWeekday(weekday);
      setPickedDate(date < today ? date : null);
    },
    [today]
  );

  const startRest = useCallback(
    (seconds: number) => setRest((current) => ({ id: (current?.id ?? 0) + 1, seconds })),
    []
  );
  const stopRest = useCallback(() => setRest(null), []);

  // O botão "Novo" do cabeçalho e o do celular registram as medidas do corpo; a sessão já tem os campos dela.
  const openMeasures = useCallback(() => setIsEditingMeasures(true), []);
  const closeMeasures = useCallback(() => setIsEditingMeasures(false), []);
  const isReady = stored !== null;
  const measuresSubtitle =
    Object.keys(workout.measures).length > 0
      ? "Alimenta os cards de Peso, Cintura e Braço · coxa"
      : "Primeira medição · alimenta os cards de Peso, Cintura e Braço · coxa";
  const chrome = useMemo<PageChrome | null>(
    () => (isReady ? { addLabel: "Registrar medidas", onAdd: openMeasures } : null),
    [isReady, openMeasures]
  );
  usePageChrome(chrome);

  if (!stored) return state.status === "error" ? <DataError /> : <WorkoutSkeleton />;

  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam (e sem os que só
  // entram depois da primeira pintura).
  const present = new Set(["head", "hero", "week", "stats", "session"]);
  if (showRest) {
    for (const name of ["volume", "records", "loads", "measures", "posture", "guide"]) present.add(name);
    if (trainingLink) present.add("training");
  }

  return (
    <>
      {/* A mesma prancha das outras páginas: uma disposição por tamanho de tela, cada card só diz o nome da sua área. */}
      <div className={BOARD_CLASS} style={getBoardStyle(WORKOUT_BOARD, present)}>
        <WorkoutHeader
          session={session}
          today={today}
          weekDays={weekDates.filter((date) => trainedDates.has(date)).length}
          className="min-w-0 [grid-area:head]"
        />
        <WorkoutHero
          today={today}
          logDate={logDate}
          selectedWeekday={selectedWeekday}
          session={session}
          loggedOnDate={loggedOnDate}
          className="min-w-0 [grid-area:hero]"
        />
        <WeekCard
          today={today}
          weekDates={weekDates}
          trainedDates={trainedDates}
          weekProgress={weekProgress}
          selectedWeekday={selectedWeekday}
          onSelectDay={selectDay}
          className="min-w-0 [grid-area:week]"
        />
        <WorkoutStats today={today} workout={workout} className="min-w-0 [grid-area:stats]" />
        {/* A `key` leva os campos de uma sessão (ou de um dia) para o outro zerados: o que se digita não vaza. */}
        <SessionCard
          key={`${session.id}-${logDate}`}
          session={session}
          workout={workout}
          today={today}
          date={logDate}
          onRest={startRest}
          className="min-w-0 [grid-area:session]"
        />

        {showRest && (
          <>
            <MuscleVolumeCard workout={workout} weekDates={weekDates} className="min-w-0 [grid-area:volume]" />
            <RecordsCard logs={workout.logs} today={today} className="min-w-0 [grid-area:records]" />
            <LoadsCard logs={workout.logs} className="min-w-0 [grid-area:loads]" />
            <MeasuresCard measures={workout.measures} onAdd={openMeasures} className="min-w-0 [grid-area:measures]" />
            {trainingLink && <TrainingCard link={trainingLink} className="min-w-0 [grid-area:training]" />}
            <PostureCard className="min-w-0 [grid-area:posture]" />
            <GuideCard className="min-w-0 [grid-area:guide]" />
          </>
        )}
      </div>

      {rest && <RestTimer key={rest.id} seconds={rest.seconds} onStop={stopRest} />}

      {isEditingMeasures && (
        <Sheet variant="modal" title="Medidas do corpo" subtitle={measuresSubtitle} onClose={closeMeasures}>
          <MeasuresForm measures={workout.measures} today={today} onClose={closeMeasures} />
        </Sheet>
      )}
    </>
  );
}

