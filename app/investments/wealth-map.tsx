"use client";

import { memo, useMemo, useRef } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAP_BOTTOM_CARD_CLASS, MAP_SIDE_CARD_CLASS } from "@/lib/board";
import { cn, round2 } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";
import type { Island } from "@/types/investment-map";
import type { PortfolioFigures } from "@/types/portfolio-analysis";

import { PlaceLabel, SceneLayers } from "./map-drawing";
import { buildGround, buildScene, placeIslands } from "./map-scene";
import { MixCard } from "./mix-card";
import { useMapFrame } from "./use-map-frame";
import { WealthStats } from "./wealth-stats";

/** O fundo e a camada tocável têm o mesmo canto: sobem além do alto da página (o que passa não rola) e vão de borda a borda. */
const FULL_BLEED = "absolute -top-72 -bottom-10 left-1/2 w-screen -translate-x-1/2";

interface WealthMapProps {
  /** O mês da página e a origem das cotações. */
  heading: React.ReactNode;
  islands: Island[];
  /** Os ativos e o guardado a CDI de hoje, e o que já deram: o card da rosca. */
  assets: AssetSummary;
  savings: number;
  reserveYield: number;
  figures: PortfolioFigures;
  /** As contas de um mês, a base dos meses que a reserva guarda; 0 sem contas. */
  monthlyCost: number;
  isLoadingPrices: boolean;
  isLoadingDividends: boolean;
  onOpenAsset: (id: string) => void;
  onOpenReserve: () => void;
  onAdd: () => void;
}

/**
 * O topo da página: o patrimônio como um arquipélago, que é o fundo da tela até os cards (pedido do dono, 2026-12-31). A
 * área de cada ilha é o que há nela. Não há simulação de aporte, rota nem seta (pedido do dono, 2027-01-01).
 */
export const WealthMap = memo(function WealthMap(props: WealthMapProps) {
  const { heading, islands, assets, savings, reserveYield, figures, monthlyCost } = props;
  const { isLoadingPrices, isLoadingDividends, onOpenAsset, onOpenReserve, onAdd } = props;
  const backdropRef = useRef<HTMLDivElement>(null);
  const seaRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const frame = useMapFrame({ backdropRef, seaRef, headingRef, panelRef, statsRef });

  const ground = useMemo(() => (frame ? buildGround(frame) : null), [frame]);
  const layout = useMemo(() => (frame && ground ? placeIslands(islands, frame, ground) : null), [islands, frame, ground]);
  const scene = useMemo(
    () => (frame && ground && layout ? buildScene(islands, layout, frame, ground) : null),
    [islands, layout, frame, ground]
  );

  const total = round2(islands.reduce((sum, island) => sum + island.value, 0));
  const reserveIsland = islands.find((island) => island.id === "reserve");
  const isCompact = ground?.isCompact ?? false;

  return (
    <section id="resumo" aria-label="Mapa do patrimônio" className="relative pb-6 sm:pb-9 xl:pb-6">
      <div
        ref={backdropRef}
        aria-hidden
        className={cn(FULL_BLEED, "-z-10 overflow-hidden bg-(--scene-sea) [mask-image:linear-gradient(to_bottom,black_calc(100%-6rem),transparent)]")}
      >
        {scene && ground && (
          <svg className="scene absolute inset-0 h-full w-full animate-fade">
            <SceneLayers layers={scene.sea} />
            <SceneLayers layers={ground.mainland.layers} />
            {scene.islands.map((island) => (
              <SceneLayers key={island.id} layers={island.layers} />
            ))}
            <SceneLayers layers={scene.boats} />
          </svg>
        )}
      </div>

      {scene && (
        <ul aria-label="Ilhas do patrimônio" className={cn(FULL_BLEED, "pointer-events-none overflow-hidden")}>
          {scene.labels.map(({ id, name, detail, box }) => (
            <li key={id} className="absolute" style={{ left: box.x, top: box.y }}>
              <PlaceLabel name={name} detail={detail} isCompact={isCompact} />
            </li>
          ))}
        </ul>
      )}

      <div ref={headingRef} className="relative z-10">
        {heading}
      </div>

      {islands.length > 0 ? (
        <div className="mt-3 grid gap-3 sm:gap-5 xl:mt-5 xl:grid-cols-[23.25rem_minmax(0,1fr)] xl:grid-rows-[1fr_auto] xl:gap-x-6">
          <div
            ref={seaRef}
            aria-hidden
            className="h-[27rem] md:h-[33rem] xl:col-start-2 xl:row-start-1 xl:h-[clamp(33rem,calc(100svh-20.125rem),41.375rem)]"
          />
          <WealthStats
            ref={statsRef}
            total={total}
            reserveShare={reserveIsland?.share ?? 0}
            reserveMonths={monthlyCost > 0 ? (reserveIsland?.value ?? 0) / monthlyCost : null}
            className={cn("relative z-10 min-w-0 xl:col-start-2 xl:row-start-2", MAP_BOTTOM_CARD_CLASS)}
          />
          {/* Na tela larga, ao lado do mar; nas outras, embaixo dele e de largura inteira. */}
          <MixCard
            ref={panelRef}
            assets={assets}
            savings={savings}
            figures={figures}
            reserveYield={reserveYield}
            isLoadingPrices={isLoadingPrices}
            isLoadingDividends={isLoadingDividends}
            onOpenAsset={onOpenAsset}
            onOpenReserve={onOpenReserve}
            className={cn(
              "relative z-10 min-w-0 self-start shadow-float xl:col-start-1 xl:row-span-2 xl:row-start-1",
              MAP_SIDE_CARD_CLASS
            )}
          />
        </div>
      ) : (
        <div className="relative z-10 mt-5 flex max-w-md flex-col items-start gap-4 rounded-[28px] bg-surface p-7 shadow-float">
          <p className="text-[15px] text-muted">
            O mapa ainda é só mar. Anote o que você tem guardado e os ativos que comprou: cada um vira uma ilha do tamanho do que vale.
          </p>
          <Button onClick={onAdd}>
            <Plus className="h-[18px] w-[18px]" aria-hidden /> Adicionar um ativo
          </Button>
        </div>
      )}
    </section>
  );
});

/** O que está escrito logo abaixo do mapa: como ler e o que se aportou no mês. */
export function MapNote({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("money mb-5 text-[14px] text-muted", className)}>
      O tamanho de cada ilha é o valor que você tem nela. {children}
    </p>
  );
}
