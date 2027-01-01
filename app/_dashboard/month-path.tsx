"use client";

import { useMemo, useRef } from "react";

import { MAP_BOTTOM_CARD_CLASS, MAP_SIDE_CARD_CLASS } from "@/lib/board";
import { cn } from "@/lib/utils";
import { getRoutePosition, getSalaryMap } from "@/lib/salary-map";
import { parseMonthKey } from "@/lib/month";
import * as salaryRouteService from "@/services/salary-route.service";
import type { MonthSummary } from "@/types/expense";
import type { CycleEarnings, CycleHours } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { ArrivalBar } from "./arrival-bar";
import { CycleNote } from "./cycle-note";
import { MAP_GRID_CLASS, MAP_SECTION_CLASS, MAP_VIEW_CLASS } from "./board-layout";
import { MapStage } from "./map-stage";
import { MonthHeading } from "./month-heading";
import { TodayCard } from "./today-card";
import { MAP_CARD, useMapCamera } from "./use-map-camera";

interface MonthPathProps {
  month: MonthKey;
  currentMonth: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  earnings: CycleEarnings;
  summary: MonthSummary;
  hours: CycleHours;
  dailyPlan: number;
  hourlyRate: number;
  hoursPerDay: number;
  /** "YYYY-MM-DD" de hoje. */
  today: string;
  selectedDate: string;
  onSelectDate: (date: string) => void;
  onLogDay: (date: string) => void;
  /** Abre a janela de folgas, no próximo dia livre ou num dia escolhido. */
  onPlanTimeOff: () => void;
  onPlanTimeOffFrom: (date: string) => void;
}

/**
 * O topo do painel: o salário do mês como um caminho no mapa, que é o fundo da página até o card das contas. Os cards
 * flutuam sobre ele; abaixo de 1280px sobra uma janela livre onde o mapa segue a seta, e os cards vêm depois dela.
 */
export function MonthPath(props: MonthPathProps) {
  const { month, currentMonth, onMonthChange, earnings, summary, hourlyRate, hoursPerDay, today } = props;
  const sectionRef = useRef<HTMLElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const route = useMemo(
    () =>
      salaryRouteService.getSalaryRoute({
        earnings,
        summary,
        hourlyRate,
        hoursPerDay,
        maxHoursPerDay: hoursPerDay,
        today,
      }),
    [earnings, summary, hourlyRate, hoursPerDay, today]
  );

  const map = getSalaryMap(parseMonthKey(month).monthIndex);
  const { x, y } = getRoutePosition(map, (route.earned / route.length) * map.routeLength);
  const camera = useMapCamera(sectionRef, viewRef, [x, y], map.routeBounds);

  return (
    <section ref={sectionRef} aria-label="Caminho do mês" className={MAP_SECTION_CLASS}>
      {camera && <MapStage key={month} route={route} earnings={earnings} camera={camera} today={today} />}

      <div className={MAP_GRID_CLASS}>
        <div {...MAP_CARD} className="relative xl:col-span-2 xl:justify-self-start">
          <MonthHeading month={month} onMonthChange={onMonthChange} currentMonth={currentMonth} />
        </div>
        <div ref={viewRef} aria-hidden className={MAP_VIEW_CLASS} />
        <div {...MAP_CARD} className="relative xl:col-start-1 xl:row-span-2 xl:row-start-2">
          <TodayCard
            route={route}
            earnings={earnings}
            selectedDate={props.selectedDate}
            onSelectDate={props.onSelectDate}
            today={today}
            hourlyRate={hourlyRate}
            hoursPerDay={hoursPerDay}
            onPlanTimeOff={props.onPlanTimeOff}
            onPlanTimeOffFrom={props.onPlanTimeOffFrom}
            className={MAP_SIDE_CARD_CLASS}
          />
        </div>
        <div className="flex flex-col gap-3 sm:gap-5 xl:contents">
          <div {...MAP_CARD} className="relative xl:col-start-3 xl:row-start-1 xl:self-start">
            <CycleNote earnings={earnings} today={today} />
          </div>
          <div {...MAP_CARD} className={cn("relative xl:col-span-2 xl:col-start-2 xl:row-start-3", MAP_BOTTOM_CARD_CLASS)}>
            <ArrivalBar
              route={route}
              earnings={earnings}
              hours={props.hours}
              dailyPlan={props.dailyPlan}
              today={today}
              onLogDay={props.onLogDay}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
