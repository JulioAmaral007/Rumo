"use client";

import { useRef } from "react";

import { MAP_BOTTOM_CARD_CLASS } from "@/lib/board";
import { cn } from "@/lib/utils";
import type { SessionId } from "@/lib/workout/plan";

import { ParkMap, type ParkStop } from "./park-map";
import { useMapFrame } from "./use-map-frame";

interface MapHeroProps {
  session: SessionId;
  stops: readonly ParkStop[];
  selectedId: string | null;
  onSelectStop: (id: string) => void;
  /** O mês da página. */
  heading: React.ReactNode;
  /** O que fica na outra ponta do mês: os avisos e as fichas. */
  controls: React.ReactNode;
  /** O bloco de anotar. */
  form: React.ReactNode;
  stats: React.ReactNode;
  className?: string;
}

/**
 * O topo da página de treino: o mapa é o fundo, de uma borda à outra da janela, e termina onde começam os cards de
 * exercícios e da semana (pedido do dono, 31/12/2026). A partir de 1280px o bloco de anotar fica ao lado do percurso;
 * antes disso, o percurso vem primeiro e o bloco embaixo.
 */
export function MapHero({
  session,
  stops,
  selectedId,
  onSelectStop,
  heading,
  controls,
  form,
  stats,
  className,
}: MapHeroProps) {
  const backdropRef = useRef<HTMLDivElement>(null);
  const windowRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const frame = useMapFrame({ backdropRef, windowRef, headingRef });

  return (
    // Do `xl` para cima a altura é a do percurso com a barra, e o bloco de anotar a preenche: trocar de exercício (um
    // aviso a mais, uma linha a menos) não faz a página subir e descer.
    <section aria-label="Percurso do treino" className={cn("relative pb-5 sm:pb-8 xl:pb-10", className)}>
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <div ref={headingRef} className="max-sm:w-full">
          {heading}
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 max-sm:w-full">{controls}</div>
      </div>

      <div className="grid gap-3 sm:gap-5 xl:mt-3 xl:grid-cols-[23.25rem_minmax(0,1fr)] xl:grid-rows-[1fr_auto]">
        <ParkMap
          session={session}
          stops={stops}
          selectedId={selectedId}
          onSelect={onSelectStop}
          frame={frame}
          backdropRef={backdropRef}
          windowRef={windowRef}
          windowClassName="h-[21rem] sm:h-[29rem] xl:col-start-2 xl:row-start-1 xl:h-[clamp(34.5rem,calc(100svh-19.625rem),41.875rem)]"
        />
        <div className="relative z-10 grid items-start gap-3 sm:grid-cols-2 sm:gap-5 xl:contents">
          <div className="relative z-10 min-w-0 xl:col-start-1 xl:row-span-2 xl:row-start-1">{form}</div>
          <div className={cn("relative z-10 min-w-0 xl:col-start-2 xl:row-start-2", MAP_BOTTOM_CARD_CLASS)}>{stats}</div>
        </div>
      </div>
    </section>
  );
}
