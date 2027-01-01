"use client";

import { memo, useCallback, useMemo, useRef, useState } from "react";
import { Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { MAP_BOTTOM_CARD_CLASS, MAP_SIDE_CARD_CLASS } from "@/lib/board";
import { cn, round2 } from "@/lib/utils";
import { addContribution, getContributionOptions, getSuggestedIsland } from "@/services/investment-map.service";
import type { AssetSummary } from "@/types/asset";
import type { Island, IslandId } from "@/types/investment-map";
import type { PortfolioFigures } from "@/types/portfolio-analysis";

import { ContributionPicker } from "./contribution-picker";
import { ISLAND_INFO } from "./island-info";
import { PlaceLabel, SailingVoyage, SceneLayers, Voyage } from "./map-drawing";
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
  /** O dinheiro novo por mês, em média. */
  averageContribution: number;
  isLoadingPrices: boolean;
  isLoadingDividends: boolean;
  onOpenAsset: (id: string) => void;
  onOpenReserve: () => void;
  onAdd: () => void;
}

/**
 * O topo da página: o patrimônio como um arquipélago, que é o fundo da tela até os cards (pedido do dono, 2026-12-31). A
 * área de cada ilha é o que há nela; tocar numa ilha aponta o aporte em experiência para lá, e o
 * barco mostra como ela ficaria.
 */
export const WealthMap = memo(function WealthMap(props: WealthMapProps) {
  const { heading, islands, assets, savings, reserveYield, figures, monthlyCost, averageContribution } = props;
  const { isLoadingPrices, isLoadingDividends, onOpenAsset, onOpenReserve, onAdd } = props;
  const [picked, setPicked] = useState<IslandId | null>(null);
  const [amount, setAmount] = useState(0);
  const [hasArrived, setHasArrived] = useState(false);

  const backdropRef = useRef<HTMLDivElement>(null);
  const seaRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLDivElement>(null);
  const pickerRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const statsRef = useRef<HTMLElement>(null);
  const frame = useMapFrame({ backdropRef, seaRef, headingRef, pickerRef, panelRef, statsRef });

  // A última posição da ilha escolhida pode ser vendida: aí volta a sugestão.
  const suggested = useMemo(() => getSuggestedIsland(islands, monthlyCost), [islands, monthlyCost]);
  const target = islands.some((island) => island.id === picked) ? picked : suggested;
  const isSimulated = amount > 0 && hasArrived;
  const shown = useMemo(
    () => (isSimulated && target ? addContribution(islands, target, amount) : islands),
    [islands, target, amount, isSimulated]
  );
  const options = useMemo(() => getContributionOptions(islands, averageContribution), [islands, averageContribution]);

  const ground = useMemo(() => (frame ? buildGround(frame) : null), [frame]);
  const base = useMemo(() => (frame && ground ? placeIslands(islands, frame, ground) : null), [islands, frame, ground]);
  const layout = useMemo(
    () => (frame && ground && base && shown !== islands ? placeIslands(shown, frame, ground, base) : base),
    [shown, islands, frame, ground, base]
  );
  const scene = useMemo(
    () => (frame && ground && layout ? buildScene(shown, layout, target, frame, ground) : null),
    [shown, layout, target, frame, ground]
  );

  const choose = useCallback((island: IslandId | null, value: number) => {
    setPicked(island);
    setAmount(value);
    setHasArrived(false);
  }, []);
  const arrive = useCallback(() => setHasArrived(true), []);

  function pick(island: IslandId) {
    if (island !== target) choose(island, amount);
  }

  const selected = shown.find((island) => island.id === target);
  const total = round2(shown.reduce((sum, island) => sum + island.value, 0));
  const reserveIsland = shown.find((island) => island.id === "reserve");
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
            {amount > 0 && !hasArrived ? (
              <SailingVoyage key={`${target}-${amount}`} route={scene.route} isCompact={isCompact} onArrive={arrive} />
            ) : null}
            {scene.islands.map((island) => (
              <g key={isSimulated && island.id === target ? `${island.id}-${amount}` : island.id} className={isSimulated && island.id === target ? "scene-grow" : undefined}>
                <SceneLayers layers={island.layers} />
              </g>
            ))}
            <SceneLayers layers={scene.boats} />
            {(amount === 0 || hasArrived) && <Voyage route={scene.route} progress={isSimulated ? 1 : 0} isCompact={isCompact} />}
          </svg>
        )}
      </div>

      {scene && layout && (
        <div className={cn(FULL_BLEED, "pointer-events-none overflow-hidden")}>
          {/* A terra também se toca; no teclado e no leitor de tela, o caminho é o nome. */}
          {layout.islands.flatMap((island) =>
            island.parts.map((part) => (
              <button
                key={`${island.id}-${part.id}`}
                type="button"
                tabIndex={-1}
                aria-hidden
                onClick={() => pick(island.id)}
                className="pointer-events-auto absolute cursor-pointer rounded-full"
                style={{ left: part.x - part.radius, top: part.y - part.radius, width: part.radius * 2, height: part.radius * 2 }}
              />
            ))
          )}
          {scene.labels.map(({ id, name, detail, box }) => (
            <button
              key={id}
              type="button"
              aria-pressed={id === target}
              aria-label={`${ISLAND_INFO[id].name}, ${detail}. Apontar o aporte para cá`}
              onClick={() => pick(id)}
              className="pointer-events-auto absolute cursor-pointer rounded-[14px] before:absolute before:-inset-1 before:content-['']"
              style={{ left: box.x, top: box.y }}
            >
              <PlaceLabel name={name} detail={detail} isSelected={id === target} isCompact={isCompact} />
            </button>
          ))}
        </div>
      )}

      <div ref={headingRef} className="relative z-10">
        {heading}
      </div>

      {selected ? (
        <div className="mt-3 grid gap-3 sm:gap-5 md:grid-cols-2 xl:mt-5 xl:grid-cols-[23.25rem_minmax(0,1fr)] xl:grid-rows-[1fr_auto] xl:gap-x-6">
          <div
            ref={seaRef}
            aria-hidden
            className="h-[27rem] md:col-span-2 md:h-[33rem] xl:col-span-1 xl:col-start-2 xl:row-start-1 xl:h-[clamp(33rem,calc(100svh-20.125rem),41.375rem)]"
          />
          <ContributionPicker
            ref={pickerRef}
            options={options}
            amount={amount}
            target={selected.id}
            hasArrived={hasArrived}
            onChange={(value) => choose(target, value)}
            className="relative z-10 min-w-0 self-start xl:col-start-2 xl:row-start-1 xl:justify-self-end"
          />
          <WealthStats
            ref={statsRef}
            total={total}
            isSimulated={isSimulated}
            reserveShare={reserveIsland?.share ?? 0}
            reserveMonths={monthlyCost > 0 ? (reserveIsland?.value ?? 0) / monthlyCost : null}
            className={cn("relative z-10 min-w-0 md:col-start-2 xl:row-start-2", MAP_BOTTOM_CARD_CLASS)}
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
              "relative z-10 min-w-0 self-start shadow-float md:col-span-2 xl:col-span-1 xl:col-start-1 xl:row-span-2 xl:row-start-1",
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
      O tamanho de cada ilha é o valor que você tem nela. Toque numa ilha para ver o que muda se o aporte for para lá. {children}
    </p>
  );
}
