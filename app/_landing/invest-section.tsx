"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

import { cn } from "@/lib/utils";

import type { ExampleHolding } from "./invest-map";
import { PANEL_TITLE, SectionHead, WRAP, formatWhole } from "./landing-ui";
import { MapStage, STAGE_CARD } from "./map-stage";
import { useNearViewport } from "./use-near-viewport";

const InvestMap = dynamic(() => import("./invest-map").then((module) => module.InvestMap), { ssr: false });

/** A carteira de exemplo: R$ 12.400, com 2 meses de reserva, 8% em internacionais e 17% em fundos. */
const HOLDINGS: readonly ExampleHolding[] = [
  { id: "reserve", name: "Reserva", values: [5187] },
  { id: "treasury", name: "Tesouro", values: [3989] },
  { id: "fii", name: "Fundos", values: [780, 700, 628] },
  { id: "international", name: "Internacionais", values: [992] },
  { id: "crypto", name: "Cripto", values: [124] },
];
/** O menor aporte em internacionais que traz os fundos de volta a 15% do patrimônio. */
const CONTRIBUTION = 1654;

/** A carteira como um arquipélago: o aporte sai do porto e faz crescer a ilha que estava abaixo do mínimo. */
export function InvestSection() {
  const [isSent, setIsSent] = useState(false);
  const [mapRef, isNear] = useNearViewport<HTMLDivElement>();
  const amount = formatWhole(CONTRIBUTION);

  return (
    <section className={WRAP}>
      <SectionHead
        id="investir"
        title="Quando sobrar, invista dentro dos seus limites."
        lead="O Rumo compara sua carteira com um limite para cada tipo e mostra o que saiu do lugar e o que um aporte resolve."
      />
      <MapStage
        height="sea"
        ground="bg-[var(--scene-sea)]"
        mapRef={mapRef}
        map={isNear && <InvestMap holdings={HOLDINGS} contribution={CONTRIBUTION} isSent={isSent} />}
      >
        <div className={cn(STAGE_CARD, "bg-surface md:col-span-2")}>
          <div className="flex flex-col gap-3" aria-live="polite">
            <h3 className={cn(PANEL_TITLE, "sm:text-[28px]")}>
              {isSent ? "Sobrou só a reserva fora do lugar" : "Três limites fora do lugar"}
            </h3>
            <p className="m-0 text-[15px] text-muted">
              {isSent
                ? `Com ${amount} em internacionais, dois limites voltaram para o lugar sem vender nada.`
                : `Neste exemplo, os limites são 6 meses de reserva, ao menos 10% em internacionais e até 15% em fundos. ${amount} resolvem dois deles, sem vender nada.`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setIsSent((current) => !current)}
            className="min-h-16 cursor-pointer rounded-[18px] bg-ink px-5 text-[16px] font-bold text-on-ink transition hover:opacity-90 active:scale-[0.98]"
          >
            {isSent ? "Voltar o barco" : `Levar ${amount}`}
          </button>
          <span className="text-[14px] text-muted">O tamanho de cada ilha é o valor guardado nela.</span>
        </div>
      </MapStage>
      <p className="m-0 mt-[18px] text-[14px] text-muted">
        O Rumo organiza e calcula com os números que você informa. Não é recomendação de investimento.
      </p>
    </section>
  );
}
