"use client";

import { useCallback, useMemo, useState } from "react";
import { toast } from "sonner";

import { saveLogEntryAction } from "@/actions/workout.actions";
import { usePageChrome, type PageChrome } from "@/components/layout/page-chrome";
import { BOARD_CLASS, getBoardStyle, MAP_SIDE_CARD_CLASS, TOP_CARD_CLASS } from "@/lib/board";
import { cn } from "@/lib/utils";
import { getPark } from "@/lib/workout/park/scenes";
import { currentMonthKey, dayLabel, todayDateValue } from "@/lib/month";
import { getSession, type SessionId } from "@/lib/workout/plan";
import { EMPTY_WORKOUT } from "@/schemas/workout.schema";
import * as overviewService from "@/services/overview.service";
import * as planService from "@/services/workout-plan.service";
import * as progressService from "@/services/workout-progress.service";
import * as strengthService from "@/services/workout-strength.service";
import * as workoutService from "@/services/workout.service";
import type { WorkoutSet } from "@/types/workout";

import { DataError } from "../_dashboard/data-status";
import { useAfterFirstPaint } from "../_dashboard/use-after-first-paint";
import { useSelectedMonth } from "../_dashboard/use-selected-month";
import { useStoredData } from "../_dashboard/use-stored-data";
import { WORKOUT_BOARD } from "./board-layout";
import { GuideCard } from "./guide-card";
import { HistoryCard } from "./history-card";
import { CHART_SESSIONS, LoadChartCard } from "./load-chart-card";
import { MapHero } from "./map-hero";
import { FIRST_MEASURE_INPUT_ID, MeasuresCard } from "./measures-card";
import { MusclesCard } from "./muscles-card";
import type { ParkStop } from "./park-map";
import { PlansCard } from "./plans-card";
import { PostureCard } from "./posture-card";
import { SessionStats } from "./session-stats";
import { SetCard } from "./set-card";
import { SheetCard } from "./sheet-card";
import type { SheetLine } from "./sheet-row";
import { SheetTabs } from "./sheet-tabs";
import { WeekCard } from "./week-card";
import { PastDayNotice, WorkoutHeading } from "./workout-header";
import { WorkoutSkeleton } from "./workout-skeleton";

/** Quantos treinos a lista mostra no mês de agora, e no máximo num mês que passou. */
const RECENT_DAYS = 6;
const MONTH_DAYS = 31;

/** Abaixo desta largura tudo se empilha: o bloco de anotar está longe da lista quando se toca num exercício. */
const STACKED_QUERY = "(max-width: 1279px)";

function scrollTo(element: HTMLElement | null, block: ScrollLogicalPosition) {
  const reducesMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element?.scrollIntoView({ block, behavior: reducesMotion ? "auto" : "smooth" });
}

/** O botão do cabeçalho leva à tabela de medidas, com o peso pronto para digitar. */
function openMeasures() {
  const input = document.getElementById(FIRST_MEASURE_INPUT_ID);
  input?.focus({ preventScroll: true });
  scrollTo(input, "center");
}

export function WorkoutView() {
  const state = useStoredData();
  const today = todayDateValue();
  const currentMonth = currentMonthKey(today);
  const [month, setMonth] = useSelectedMonth();
  const stored = state.status === "ready" ? state : null;
  const workout = stored?.workout ?? EMPTY_WORKOUT;
  const income = stored?.income;

  // A ficha e o exercício escolhidos; `null` segue o dia e o primeiro exercício sem todas as séries.
  const [pickedSession, setPickedSession] = useState<SessionId | null>(null);
  const [pickedId, setPickedId] = useState<string | null>(null);
  // O dia já passado desta semana que recebe o registro; `null` é hoje.
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  // O que fica abaixo do primeiro card entra depois que o topo já está na tela.
  const showRest = useAfterFirstPaint(stored !== null);

  const plan = planService.getPlan(workout);
  const logDate = pickedDate ?? today;
  const todaySession = plan.week[planService.weekIndexOf(today)] ?? null;
  const session = pickedSession ?? plan.week[planService.weekIndexOf(logDate)] ?? planService.getOpeningSession(plan, today);

  const sheet = useMemo(() => planService.getSheet(plan, session), [plan, session]);
  const lines = useMemo<SheetLine[]>(
    () =>
      sheet.map((exercise) => {
        const log = workoutService.getExerciseLog(workout, exercise.id);
        const advice = strengthService.getProgressAdvice(log, exercise, logDate);
        return {
          exercise,
          entry: log[logDate],
          previous: advice ? workoutService.describeSets(log[advice.last.date].sets) : null,
          advice,
        };
      }),
    [sheet, workout, logDate]
  );

  const progress = useMemo(() => progressService.getSheetProgress(lines), [lines]);
  const stops = useMemo<ParkStop[]>(
    () =>
      lines.map((line) => ({
        id: line.exercise.id,
        name: line.exercise.name,
        sets: line.exercise.sets,
        done: progressService.countDoneSets(line),
      })),
    [lines]
  );

  const isIncomplete = (line: SheetLine) => (line.entry?.sets.length ?? 0) < line.exercise.sets;
  const selected = lines.find((line) => line.exercise.id === pickedId) ?? lines.find(isIncomplete) ?? lines[0] ?? null;
  const selectedIndex = selected ? lines.indexOf(selected) : 0;
  // O próximo sem todas as séries, dando a volta na ficha.
  const next = [...lines.slice(selectedIndex + 1), ...lines.slice(0, selectedIndex)].find(isIncomplete) ?? null;
  const nextId = next?.exercise.id ?? null;

  const selectedExerciseId = selected?.exercise.id ?? null;
  const points = useMemo(
    () =>
      selectedExerciseId
        ? strengthService
            .getLoadPoints(workoutService.getExerciseLog(workout, selectedExerciseId), `${month}-31`)
            .slice(-CHART_SESSIONS)
        : [],
    [workout, selectedExerciseId, month]
  );

  const weekDates = useMemo(() => workoutService.getWeekDates(today), [today]);
  const days = useMemo(
    () => planService.getWeek(plan, weekDates, workoutService.getTrainedDates(workout)),
    [plan, weekDates, workout]
  );
  const weeks = useMemo(
    () => (income ? overviewService.getRecentTrainingWeeks(workout, income, today) : []),
    [workout, income, today]
  );
  const link = useMemo(
    () => (income ? overviewService.getTrainingLink(workout, income, today) : null),
    [workout, income, today]
  );
  const isPastMonth = month !== currentMonth;
  const history = useMemo(
    () =>
      isPastMonth
        ? workoutService.getHistory(workout, MONTH_DAYS, month)
        : workoutService.getHistory(workout, RECENT_DAYS),
    [workout, month, isPastMonth]
  );

  // As funções de estado nunca mudam; estão nas dependências porque o compilador do React as exige ali.
  const selectExercise = useCallback((id: string) => {
    setPickedId(id);
    if (window.matchMedia(STACKED_QUERY).matches) scrollTo(document.getElementById("anotar"), "start");
  }, [setPickedId]);
  // No mapa o bloco de anotar já está ao lado (ou logo embaixo): só troca.
  const selectStop = useCallback((id: string) => setPickedId(id), [setPickedId]);
  const selectSession = useCallback((id: SessionId) => {
    setPickedSession(id);
    setPickedId(null);
  }, [setPickedSession, setPickedId]);
  const pickDay = useCallback(
    (date: string) => {
      setPickedDate(date < today ? date : null);
      setPickedSession(null);
      setPickedId(null);
    },
    [today, setPickedDate, setPickedSession, setPickedId]
  );
  const backToToday = useCallback(() => pickDay(today), [pickDay, today]);
  const goToNext = useCallback(() => setPickedId(nextId), [nextId, setPickedId]);
  const saveSets = useCallback(
    (exerciseId: string, sets: WorkoutSet[], note: string | null) => {
      // Quem anota fica no exercício: completar as séries não troca o bloco sozinho.
      setPickedId(exerciseId);
      void saveLogEntryAction({ exercise: exerciseId, date: logDate, sets, note }).then((result) => {
        if (result.error) toast.error(result.error);
      });
    },
    [logDate, setPickedId]
  );

  const isReady = stored !== null;
  const chrome = useMemo<PageChrome | null>(
    () => (isReady ? { addLabel: "Anotar medidas", buttonLabel: "Anotar medidas", shortLabel: "Medidas", onAdd: openMeasures } : null),
    [isReady]
  );
  usePageChrome(chrome);

  if (!stored) return state.status === "error" ? <DataError /> : <WorkoutSkeleton />;

  // Os cards que existem agora: a disposição de cada tamanho de tela se refaz sem os que faltam (e sem os que só
  // entram depois da primeira pintura).
  const present = new Set(["map", "sheet", "week"]);
  if (showRest) {
    for (const name of ["measures", "plans", "muscles", "history", "posture", "guide"]) present.add(name);
    if (selected) present.add("chart");
  }

  const eyebrow =
    logDate !== today ? `Treino de ${dayLabel(logDate)}` : session === todaySession ? "Treino de hoje" : "Ficha";
  const hasSetsToday = (selected?.entry?.sets.length ?? 0) > 0;
  const advice = selected?.advice ?? null;
  const pendingKg =
    !isPastMonth && logDate === today && !hasSetsToday && advice
      ? advice.kind === "stalled"
        ? advice.last.kg
        : advice.kg
      : null;

  return (
    // A mesma prancha das outras páginas: uma disposição por tamanho de tela, cada card só diz o nome da sua área.
    <div className={BOARD_CLASS} style={getBoardStyle(WORKOUT_BOARD, present)}>
      <MapHero
        session={session}
        stops={stops}
        selectedId={selected?.exercise.id ?? null}
        onSelectStop={selectStop}
        heading={<WorkoutHeading month={month} currentMonth={currentMonth} onMonthChange={setMonth} />}
        controls={
          <>
            {pickedDate && <PastDayNotice date={pickedDate} onBackToToday={backToToday} />}
            <SheetTabs session={session} todaySession={todaySession} onChange={selectSession} />
          </>
        }
        form={
          selected && (
            <SetCard
              sheetName={getSession(session).tab}
              position={selectedIndex + 1}
              total={lines.length}
              line={selected}
              date={logDate}
              nextName={next?.exercise.name ?? null}
              onNext={goToNext}
              onSave={saveSets}
              className={MAP_SIDE_CARD_CLASS}
            />
          )
        }
        stats={
          <SessionStats
            eyebrow={`${eyebrow} · ${getPark(session).name}`}
            sheetName={getSession(session).tab}
            {...progress}
            isToday={logDate === today}
          />
        }
        className="min-w-0 [grid-area:map]"
      />
      <SheetCard
        session={session}
        lines={lines}
        done={progress.done}
        planned={progress.planned}
        selectedId={selected?.exercise.id ?? null}
        onSelect={selectExercise}
        className={cn("min-w-0 [grid-area:sheet]", TOP_CARD_CLASS)}
      />
      <WeekCard
        days={days}
        today={today}
        logDate={logDate}
        onPickDay={pickDay}
        weeks={weeks}
        link={link}
        className={cn("min-w-0 [grid-area:week]", TOP_CARD_CLASS)}
      />

      {showRest && (
        <>
          {selected && (
            <LoadChartCard
              exercise={selected.exercise}
              points={points}
              pendingKg={pendingKg}
              today={today}
              className="min-w-0 [grid-area:chart]"
            />
          )}
          <MusclesCard plan={plan} className="min-w-0 [grid-area:muscles]" />
          <MeasuresCard measures={workout.measures} today={today} className="min-w-0 [grid-area:measures]" />
          <PlansCard plan={plan} className="min-w-0 [grid-area:plans]" />
          <HistoryCard days={history} month={isPastMonth ? month : null} className="min-w-0 [grid-area:history]" />
          <PostureCard logs={workout.logs} date={logDate} today={today} className="min-w-0 [grid-area:posture]" />
          <GuideCard className="min-w-0 [grid-area:guide]" />
        </>
      )}
    </div>
  );
}
