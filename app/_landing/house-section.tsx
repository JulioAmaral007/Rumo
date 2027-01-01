"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";

import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";

import { SectionHead, WRAP } from "./landing-ui";
import { MapStage, STAGE_CARD } from "./map-stage";
import { useNearViewport } from "./use-near-viewport";

const HouseMap = dynamic(() => import("./house-map").then((module) => module.HouseMap), { ssr: false });

const RENT = 1200;
const UTILITIES = 760;
/** O cartão do mês de exemplo: o gasto e a meta de cada categoria (R$ 1.640 no total). */
const CARD = [
  { category: "market", spent: 620, goal: 700 },
  { category: "fuel", spent: 410, goal: 700 },
  { category: "meat", spent: 210, goal: 600 },
  { category: "installment", spent: 400, goal: 650 },
] as const;
const BASE_CARD = CARD.reduce((sum, item) => sum + item.spent, 0);
const QUICK_BUYS = [
  { category: "market", name: "Mercado", value: 86.4 },
  { category: "fuel", name: "Gasolina", value: 120 },
  { category: "meat", name: "Carne", value: 64.9 },
] as const;

type QuickBuy = (typeof QUICK_BUYS)[number];

/** A casa dividida por dois num mapa: cada compra lançada enche a rua dela e muda a parte de cada um. */
export function HouseSection() {
  const [buys, setBuys] = useState<QuickBuy[]>([]);
  const [mapRef, isNear] = useNearViewport<HTMLDivElement>();
  const values = useMemo(
    () =>
      CARD.map((item) => ({
        ...item,
        spent: round2(buys.reduce<number>((sum, buy) => (buy.category === item.category ? sum + buy.value : sum), item.spent)),
      })),
    [buys]
  );
  const extra = round2(buys.reduce<number>((sum, buy) => sum + buy.value, 0));
  const total = round2(BASE_CARD + extra + RENT + UTILITIES);

  return (
    <section className={WRAP}>
      <SectionHead
        id="casa"
        title="A casa dividida sem planilha."
        lead="Cada gasto da casa vira uma rua do bairro. Ela enche a cada compra, e o que passa do marcador passou da meta."
      />
      <MapStage height="town" ground="bg-map-street" mapRef={mapRef} map={isNear && <HouseMap values={values} />}>
        <div className={cn(STAGE_CARD, "bg-surface md:col-span-2")}>
          <div className="flex flex-col gap-1.5">
            <span className="text-[15px] text-muted">Ana e Léo pagam, cada um</span>
            <span className="money whitespace-nowrap text-[38px] font-bold leading-none tracking-[-0.05em] sm:text-[44px]">
              {formatCurrencyBRL(total / 2)}
            </span>
            <span className="mt-1.5 text-[14px] text-muted">
              A casa custa <strong className="money text-ink">{formatCurrencyBRL(total)}</strong>, com aluguel de R$&nbsp;1.200 e
              R$&nbsp;760 de luz e água.
            </span>
          </div>
          <div className="flex flex-col gap-2.5 border-t border-line pt-5">
            <strong className="text-[17px] font-bold leading-tight tracking-[-0.02em]">Lance uma compra e veja a rua encher</strong>
            <div className="grid gap-2 sm:max-xl:grid-cols-3">
              {QUICK_BUYS.map((buy) => (
                <button
                  key={buy.category}
                  type="button"
                  onClick={() => setBuys((current) => [...current, buy])}
                  className="flex min-h-12 cursor-pointer items-center justify-between gap-3 rounded-[16px] bg-raised px-5 text-[15px] transition hover:bg-track active:scale-[0.98]"
                >
                  {buy.name}
                  <strong className="money font-bold">{formatCurrencyBRL(buy.value)}</strong>
                </button>
              ))}
            </div>
            <div className="flex min-h-12 flex-wrap items-center gap-x-3 text-[14px] text-muted">
              <span aria-live="polite">
                {buys.length > 0 &&
                  `${buys.length} ${buys.length === 1 ? "compra lançada" : "compras lançadas"}, ${formatCurrencyBRL(extra / 2)} a mais para cada um`}
              </span>
              {buys.length > 0 && (
                <button
                  type="button"
                  onClick={() => setBuys([])}
                  className="min-h-11 cursor-pointer font-semibold text-ink underline underline-offset-[3px]"
                >
                  Limpar
                </button>
              )}
            </div>
          </div>
        </div>
      </MapStage>
    </section>
  );
}
