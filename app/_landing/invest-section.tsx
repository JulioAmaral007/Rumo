"use client";

import dynamic from "next/dynamic";

import type { ExampleHolding } from "./invest-map";
import { SectionHead, WRAP } from "./landing-ui";
import { MapStage } from "./map-stage";
import { useNearViewport } from "./use-near-viewport";

const InvestMap = dynamic(() => import("./invest-map").then((module) => module.InvestMap), { ssr: false });

/** A carteira de exemplo: R$ 12.400. */
const HOLDINGS: readonly ExampleHolding[] = [
  { id: "reserve", name: "Reserva", values: [5187] },
  { id: "treasury", name: "Tesouro", values: [3989] },
  { id: "fii", name: "Fundos", values: [780, 700, 628] },
  { id: "international", name: "Internacionais", values: [992] },
  { id: "crypto", name: "Cripto", values: [124] },
];
/** A carteira como um arquipélago, como no mapa da página de investimentos. */
export function InvestSection() {
  const [mapRef, isNear] = useNearViewport<HTMLDivElement>();

  return (
    <section className={WRAP}>
      <SectionHead
        id="investir"
        title="Quando sobrar, veja o que você já juntou."
        lead="Cada tipo de investimento é uma ilha, e o tamanho dela é o valor que você tem lá."
      />
      <MapStage height="sea" ground="bg-[var(--scene-sea)]" mapRef={mapRef} map={isNear && <InvestMap holdings={HOLDINGS} />} />
      <p className="m-0 mt-[18px] text-[14px] text-muted">
        O Rumo organiza e calcula com os números que você informa. Não é recomendação de investimento.
      </p>
    </section>
  );
}
