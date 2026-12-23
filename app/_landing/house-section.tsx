"use client";

import { useState } from "react";

import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";

import { PANEL, SectionHead, WRAP } from "./landing-ui";

const BASE_CARD = 1640;
const RENT = 1200;
const UTILITIES = 760;
const QUICK_BUYS = [
  { name: "Mercado", value: 86.4 },
  { name: "Gasolina", value: 120 },
  { name: "Carne", value: 64.9 },
] as const;

const BLOCK =
  "motion-size flex min-w-0 flex-col justify-center overflow-hidden whitespace-nowrap px-2.5 sm:px-5 [&>*]:overflow-hidden [&>*]:text-ellipsis";
const NAME = "text-[14px] font-bold sm:text-[16px]";
const VALUE = "money text-[13px] sm:text-[15px]";

/** A casa dividida por dois, com compras para lançar e ver a parte de cada um mudar. */
export function HouseSection() {
  const [buys, setBuys] = useState<number[]>([]);
  const extra = round2(buys.reduce((sum, value) => sum + value, 0));
  const card = round2(BASE_CARD + extra);
  const total = round2(card + RENT + UTILITIES);
  const each = round2(total / 2);

  return (
    <section className={WRAP}>
      <SectionHead
        id="casa"
        title="A casa dividida sem planilha."
        lead="Lance as contas e as compras da casa. O Rumo soma tudo, divide por dois e diz quanto cada um paga."
      />
      <div className={cn(PANEL, "grid gap-9 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:gap-16")}>
        <div className="flex flex-col gap-2.5">
          <span className="text-[15px] font-medium text-muted">Cada um paga</span>
          <span className="money whitespace-nowrap text-[38px] font-bold leading-none tracking-[-0.045em] sm:text-[48px]">
            {formatCurrencyBRL(each)}
          </span>
          <div className="mt-auto flex flex-col gap-3 pt-8">
            <span className="text-[16px] font-semibold">Lance uma compra e veja a parte mudar</span>
            <div className="flex flex-wrap gap-2">
              {QUICK_BUYS.map((buy) => (
                <button
                  key={buy.name}
                  type="button"
                  onClick={() => setBuys((current) => [...current, buy.value])}
                  className="min-h-12 cursor-pointer rounded-full bg-raised px-5 text-[15px] transition-colors hover:bg-track active:scale-[0.97]"
                >
                  {buy.name} <strong className="font-bold">{formatCurrencyBRL(buy.value)}</strong>
                </button>
              ))}
            </div>
            <div className="flex min-h-11 flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted">
              {buys.length > 0 && (
                <>
                  <span aria-live="polite">
                    {buys.length} {buys.length === 1 ? "compra lançada" : "compras lançadas"}, {formatCurrencyBRL(extra / 2)} a mais para
                    cada um
                  </span>
                  <button
                    type="button"
                    onClick={() => setBuys([])}
                    className="min-h-11 cursor-pointer font-semibold text-ink underline underline-offset-[3px]"
                  >
                    Limpar
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2.5">
          <div className="flex justify-between gap-3 text-[15px] text-muted">
            <span>Para onde vai</span>
            <span>
              <strong className="money text-ink">{formatCurrencyBRL(total)}</strong> no mês
            </span>
          </div>
          <div className="flex h-[108px] gap-1.5 sm:h-32">
            <div className={cn(BLOCK, "rounded-[10px] rounded-tl-[24px] bg-asset-fii text-on-asset max-sm:whitespace-normal")} style={{ flex: `${card} 1 0px` }}>
              <strong className={cn(NAME, "leading-tight")}>Cartão da casa</strong>
              <span className={VALUE}>{formatCurrencyBRL(card)}</span>
            </div>
            <div className={cn(BLOCK, "rounded-[10px] bg-raised")} style={{ flex: `${RENT} 1 0px` }}>
              <strong className={NAME}>Aluguel</strong>
              <span className={VALUE}>{formatCurrencyBRL(RENT)}</span>
            </div>
            <div className={cn(BLOCK, "rounded-[10px] rounded-tr-[24px] bg-raised max-sm:whitespace-normal")} style={{ flex: `${UTILITIES} 1 0px` }}>
              <strong className={cn(NAME, "leading-tight")}>Luz e água</strong>
              <span className={cn(VALUE, "max-sm:hidden")}>{formatCurrencyBRL(UTILITIES)}</span>
            </div>
          </div>
          {/* Como na página Casa: a primeira pessoa é rosa e a segunda, verde. */}
          <div className="flex h-[108px] gap-1.5 sm:h-32">
            <div className={cn(BLOCK, "flex-1 rounded-[10px] rounded-bl-[24px] bg-partner text-on-lime")}>
              <strong className={NAME}>Ana</strong>
              <span className={VALUE}>{formatCurrencyBRL(each)}</span>
            </div>
            <div className={cn(BLOCK, "flex-1 rounded-[10px] rounded-br-[24px] bg-lime text-on-lime")}>
              <strong className={NAME}>Léo</strong>
              <span className={VALUE}>{formatCurrencyBRL(each)}</span>
            </div>
          </div>
          <span className="text-[15px] text-muted">Quem paga</span>
        </div>
      </div>
    </section>
  );
}
