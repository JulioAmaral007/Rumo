"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, CalendarDays, Dumbbell, TrendingUp } from "lucide-react";

import type { DockShortcuts } from "@/components/layout/mobile-dock";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { Sheet } from "@/components/ui/sheet";
import { BOARD_CLASS, MASONRY_BESIDE_CLASS, getBoardStyle, type BoardLayouts } from "@/lib/board";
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

/**
 * A disposição em cada tamanho de tela (ver `lib/board.ts` e o `BOARD` do painel). O topo (resumo e números) é a grade
 * de áreas; o corpo (`body`: sessão, cargas, medidas, registro, lordose e sistema) é uma área com colunas que se
 * equilibram (`MASONRY_BESIDE_CLASS`): cada card tem a altura do próprio conteúdo e fica logo abaixo do anterior, sem vão
 * dentro nem entre eles. A ordem no código é a do celular: a sessão logo depois do resumo.
 * - colunas do corpo: 1 no celular, 2 no tablet e no notebook, 3 na tela larga.
 * - ultrawide: o resumo vira uma coluna à esquerda, com o corpo (3 colunas) ao lado.
 */
const BOARD: BoardLayouts = {
  phone: ["hero", "stats", "body"],
  tablet: ["hero:2", "stats:2", "body:2"],
  laptop: ["hero:12", "stats:12", "body:12"],
  wide: ["hero:12", "stats:12", "body:12"],
  ultra: ["hero:4 stats:8", "hero:4 body:8"],
};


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
  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam.
  const present = new Set(["hero", "stats", "body"]);

  return (
    <>
      {/* A mesma prancha das outras páginas: uma disposição por tamanho de tela, cada card só diz o nome da sua área. */}
      <div className={BOARD_CLASS} style={getBoardStyle(BOARD, present)}>
        <WorkoutHero
          today={today}
          weekDates={weekDates}
          trainedDates={trainedDates}
          selectedWeekday={selectedWeekday}
          onSelectWeekday={setSelectedWeekday}
          session={session}
          loggedToday={loggedToday}
          className="min-w-0 [grid-area:hero] ultra:self-start"
        />
        <WorkoutStats
          today={today}
          sets={totalSets(session)}
          logged={loggedToday.filter(Boolean).length}
          exercises={session.exercises.length}
          weekDays={weekDates.filter((date) => trainedDates.has(date)).length}
          lastDate={lastDate}
          weight={workoutService.getLatestMeasure(workout.measures, "weight")?.value ?? null}
          className="min-w-0 [grid-area:stats]"
        />

        <div className={MASONRY_BESIDE_CLASS} style={{ gridArea: "body" }}>
          {/* A `key` leva os campos de uma sessão para a outra zerados: o que se digita não vaza para o exercício vizinho. */}
          <SessionCard key={session.id} session={session} workout={workout} today={today} onRest={startRest} />

          {showRest && (
            <>
              <LoadsCard logs={workout.logs} />
              <MeasuresCard measures={workout.measures} onAdd={openMeasures} />
              <HistoryCard workout={workout} />
              <PostureCard />
              <GuideCard />
            </>
          )}
        </div>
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

