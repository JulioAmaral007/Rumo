"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import type { SessionId } from "@/lib/workout/plan";
import { cn } from "@/lib/utils";

import { SectionHead, WRAP } from "./landing-ui";
import { MapStage, STAGE_CARD, STAGE_FLOAT } from "./map-stage";
import { useNearViewport } from "./use-near-viewport";

const WorkoutMap = dynamic(() => import("./workout-map").then((module) => module.WorkoutMap), { ssr: false });

const SETS_PER_EXERCISE = 3;

interface ExampleSheet {
  id: SessionId;
  name: string;
  place: string;
  exercises: readonly string[];
  /** A carga de cada exercício, em kg. */
  loads: readonly number[];
}

const SHEETS: readonly ExampleSheet[] = [
  { id: "pu", name: "Empurrar", place: "pista de atletismo", exercises: ["Supino", "Crucifixo", "Elevação lateral", "Tríceps"], loads: [22, 15, 8, 25] },
  { id: "pl", name: "Puxar", place: "quadras", exercises: ["Puxada alta", "Remada", "Pull-over", "Rosca direta"], loads: [50, 45, 20, 18] },
  { id: "pe", name: "Perna", place: "subida do morro", exercises: ["Leg press", "Extensora", "Flexora", "Panturrilha"], loads: [120, 45, 40, 70] },
];
/** Cada ficha começa com o primeiro exercício feito e o segundo pela metade. */
const STARTING_SETS = 4;

/** O treino no mapa: anotar uma série anda um passo no percurso da ficha. */
export function WorkoutSection() {
  const [index, setIndex] = useState(0);
  const [doneBySheet, setDoneBySheet] = useState<number[]>(() => SHEETS.map(() => STARTING_SETS));
  const [mapRef, isNear] = useNearViewport<HTMLDivElement>();
  const sheet = SHEETS[index];
  const done = doneBySheet[index];
  const total = sheet.exercises.length * SETS_PER_EXERCISE;
  const isFinished = done >= total;
  const current = Math.min(sheet.exercises.length - 1, Math.floor(done / SETS_PER_EXERCISE));

  function logSet() {
    setDoneBySheet((all) => all.map((value, item) => (item === index ? (isFinished ? 0 : value + 1) : value)));
  }

  return (
    <section className={WRAP}>
      <SectionHead
        id="treino"
        title="Seu treino também tem caminho."
        lead="Cada ficha é um parque e cada série é um passo. O Rumo lembra a carga da última vez e diz quando subir."
      />
      <MapStage
        height="town"
        ground="bg-park-ground"
        mapRef={mapRef}
        map={
          isNear && <WorkoutMap session={sheet.id} exercises={sheet.exercises} setsPerExercise={SETS_PER_EXERCISE} done={done} />
        }
      >
        <div className={cn(STAGE_FLOAT, "p-2 md:max-xl:col-span-2 xl:right-6 xl:top-6")}>
          <div role="group" aria-label="Escolher ficha" className="flex gap-1">
            {SHEETS.map((item, position) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={position === index}
                onClick={() => setIndex(position)}
                className={cn(
                  "h-11 flex-1 cursor-pointer rounded-full px-[18px] text-[15px] font-semibold transition-colors",
                  position === index ? "bg-ink text-on-ink" : "text-ink hover:bg-raised"
                )}
              >
                {item.name}
              </button>
            ))}
          </div>
        </div>
        <div className={cn(STAGE_CARD, "lime-scope bg-lime text-ink md:col-span-2")}>
          <div className="flex flex-col gap-1.5" aria-live="polite">
            <span className="text-[15px] font-medium">
              {sheet.name}, {sheet.place}
            </span>
            <h3 className="m-0 text-[30px] font-bold leading-none tracking-[-0.045em] sm:text-[34px]">
              {isFinished ? "Treino completo" : sheet.exercises[current]}
            </h3>
            <p className="m-0 mt-1.5 text-[15px] font-medium">
              {isFinished
                ? `Você anotou as ${total} séries.`
                : `Série ${(done % SETS_PER_EXERCISE) + 1} de ${SETS_PER_EXERCISE}, com ${sheet.loads[current]} kg.`}
            </p>
          </div>
          <button
            type="button"
            onClick={logSet}
            className="flex min-h-16 cursor-pointer items-center justify-between gap-3 rounded-[18px] bg-ink px-5 text-[16px] font-bold text-on-ink transition hover:opacity-90 active:scale-[0.98]"
          >
            {isFinished ? "Começar de novo" : "Anotar série"}
            <span className="text-lime">
              {done} de {total} séries
            </span>
          </button>
        </div>
      </MapStage>
    </section>
  );
}
