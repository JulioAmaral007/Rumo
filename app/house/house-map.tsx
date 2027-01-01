"use client";

import { memo, useMemo, useRef, useState } from "react";

import { MAP_BOTTOM_CARD_CLASS, MAP_SIDE_CARD_CLASS } from "@/lib/board";
import { getStreetsBounds, layoutStreets } from "@/lib/house-map/streets";
import { cn } from "@/lib/utils";
import type { Pace } from "@/services/house-compare.service";
import type { CategoryStatus, HouseMonth } from "@/services/house-summary.service";
import type { HouseSettings, PurchaseCategory } from "@/types/house";
import type { MonthKey } from "@/types/month";

import { MAP_ENTRY_CLASS, MAP_FREE_CLASS, MAP_GRID_CLASS, MAP_PEOPLE_CLASS, MAP_SHARE_CLASS } from "./map-layout";
import { MapBackground } from "./map-background";
import { MapPins } from "./map-pins";
import { PaidPeople } from "./paid-people";
import { PurchaseEntryCard } from "./purchase-entry-card";
import { ShareSummary } from "./share-summary";
import { useMapView } from "./use-map-view";

interface HouseMapProps {
  month: MonthKey;
  today: string;
  people: HouseSettings["people"];
  paid: number[] | undefined;
  summary: HouseMonth;
  /** Cada categoria do cartão contra a meta: uma rua cada. */
  statuses: CategoryStatus[];
  pace: Pace;
  isOpen: boolean;
  onScan: () => void;
}

/**
 * O topo de "Este mês": o mapa dos gastos é o fundo da página, e sobre ele ficam o lançamento da compra, quem já pagou e
 * quanto cada um paga. As ruas se encaixam no espaço que esses cards deixam livre.
 */
export const HouseMap = memo(function HouseMap({ month, today, people, paid, summary, statuses, pace, isOpen, onScan }: HouseMapProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const freeRef = useRef<HTMLDivElement>(null);
  const layerRef = useRef<HTMLDivElement>(null);
  const [category, setCategory] = useState<PurchaseCategory>("market");

  // Antes do primeiro dia e no último, "onde deveria estar hoje" é a própria casa ou o fim da rua: não há o que marcar.
  const isUnderway = isOpen && pace.elapsed > 0 && pace.elapsed < pace.days;
  const { streets, bounds } = useMemo(() => {
    // "Outros" só tem rua quando tem compra, como no card das metas.
    const shown = statuses.filter((status) => status.category !== "other" || status.spent > 0);
    const laidOut = layoutStreets(shown, isUnderway ? pace.elapsed / pace.days : null);
    return { streets: laidOut, bounds: getStreetsBounds(laidOut) };
  }, [statuses, isUnderway, pace.elapsed, pace.days]);
  const view = useMapView({ sectionRef, freeRef, layerRef }, bounds);

  const selected = statuses.find((status) => status.category === category) ?? statuses[0];

  return (
    <section ref={sectionRef} aria-label="Mapa dos gastos da casa" className="relative mb-10 xl:mb-16">
      <MapBackground ref={layerRef} view={view} streets={streets} />
      <div className={MAP_GRID_CLASS}>
        <div ref={freeRef} aria-hidden className={MAP_FREE_CLASS} />
        <PurchaseEntryCard
          month={month}
          today={today}
          people={people}
          pace={pace}
          status={selected}
          onCategoryChange={setCategory}
          isOpen={isOpen}
          onScan={onScan}
          className={cn(MAP_ENTRY_CLASS, MAP_SIDE_CARD_CLASS)}
        />
        <PaidPeople month={month} people={people} paid={paid} isDisabled={summary.share === 0} className={MAP_PEOPLE_CLASS} />
        <ShareSummary month={month} summary={summary} pace={pace} isOpen={isOpen} className={cn(MAP_SHARE_CLASS, MAP_BOTTOM_CARD_CLASS)} />
      </div>
      {view && <MapPins view={view} streets={streets} statuses={statuses} selected={category} onSelect={setCategory} />}
    </section>
  );
});
