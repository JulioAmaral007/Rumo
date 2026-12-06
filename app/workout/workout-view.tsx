"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CalendarDays, Dumbbell, TrendingUp } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { todayDateValue, weekdayOfDate } from "@/lib/month";
import { WEEK_PLAN, exerciseIdOf, getSession, totalSets } from "@/lib/workout/plan";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import * as workoutService from "@/services/workout.service";

import { DataStatus } from "../_dashboard/data-status";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useStoredData } from "../_dashboard/use-stored-data";
import { GuideCard } from "./guide-card";
import { HistoryCard } from "./history-card";
import { MeasuresForm, preloadWorkoutForms } from "./lazy-forms";
import { LoadsCard } from "./loads-card";
import { MeasuresCard } from "./measures-card";
import { PostureCard } from "./posture-card";
import { RestTimer, type RestRequest } from "./rest-timer";
import { SessionCard } from "./session-card";
import { WorkoutHero } from "./workout-hero";
import { WorkoutStats } from "./workout-stats";

/** Os atalhos da barra do celular, para os cards desta página. */
const DOCK: DockShortcuts = [
  { icon: CalendarDays, label: "Resumo", target: "resumo" },
  { icon: Dumbbell, label: "Treino", target: "treino" },
  { icon: TrendingUp, label: "Evolução", target: "evolucao" },
  { icon: BookOpen, label: "Sistema", target: "guia" },
];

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
  const loggedToday = useMemo(
    () => session.exercises.map((exercise) => workout.logs[exerciseIdOf(session.id, exercise.key)]?.[today] !== undefined),
    [session, workout.logs, today]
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
  const chrome = useMemo<PageChrome | null>(
    () => (isReady ? { addLabel: "Registrar medidas", onAdd: openMeasures, shortcuts: showRest ? DOCK : null } : null),
    [isReady, showRest, openMeasures]
  );
  usePageChrome(chrome);

  if (!stored) return <DataStatus status={state.status === "loading" ? "loading" : "error"} />;

  const lastDate = [...trainedDates].sort().at(-1) ?? null;

  return (
    <>
      {/*
        A mesma grade das outras páginas: o resumo e a faixa de números ocupam a largura toda; a sessão do dia fica à
        esquerda e, à direita, uma coluna com a evolução, as medidas e o registro. No celular a coluna se desfaz
        (`contents`) e a ordem vem de `order-*`.
      */}
      <div className="grid grid-cols-1 gap-3 sm:gap-5 lg:grid-cols-12">
        <WorkoutHero
          today={today}
          weekDates={weekDates}
          trainedDates={trainedDates}
          selectedWeekday={selectedWeekday}
          onSelectWeekday={setSelectedWeekday}
          session={session}
          loggedToday={loggedToday}
          className="order-1 min-w-0 lg:col-span-12"
        />
        <WorkoutStats
          today={today}
          sets={totalSets(session)}
          logged={loggedToday.filter(Boolean).length}
          exercises={session.exercises.length}
          weekDays={weekDates.filter((date) => trainedDates.has(date)).length}
          lastDate={lastDate}
          weight={workoutService.getLatestMeasure(workout.measures, "weight")?.value ?? null}
          className="order-1 min-w-0 lg:col-span-12"
        />

        {/* A `key` leva os campos de uma sessão para a outra zerados: o que se digita não vaza para o exercício vizinho. */}
        <SessionCard
          key={session.id}
          session={session}
          workout={workout}
          today={today}
          onRest={startRest}
          className="order-2 min-w-0 lg:col-span-7"
        />

        {showRest && (
          <>
            <div className="contents lg:order-3 lg:col-span-5 lg:flex lg:min-w-0 lg:flex-col lg:gap-5">
              <LoadsCard logs={workout.logs} className="order-3 min-w-0" />
              <MeasuresCard measures={workout.measures} onAdd={openMeasures} className="order-4 min-w-0" />
              <HistoryCard workout={workout} className="order-5 min-w-0 lg:flex-1" />
            </div>
            <PostureCard className="order-6 min-w-0 lg:col-span-12" />
            <GuideCard className="order-7 min-w-0 lg:col-span-12" />
          </>
        )}
      </div>

      {rest && <RestTimer key={rest.id} seconds={rest.seconds} onStop={stopRest} />}

      {isEditingMeasures && (
        <Sheet title="Medidas do corpo" onClose={closeMeasures}>
          <MeasuresForm measures={workout.measures} today={today} onClose={closeMeasures} />
        </Sheet>
      )}
    </>
  );
}

