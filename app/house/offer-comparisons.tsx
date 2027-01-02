"use client";

import { Check } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { OfferComparison, OfferStore } from "@/services/offers.service";

import { ClubPrice, OfferValidity } from "./offer-price";

interface OfferComparisonsProps {
  comparisons: OfferComparison[];
  stores: OfferStore[];
  today: string;
}

/** O mesmo produto nos dois mercados, pelo preço do quilo, do litro ou da unidade. */
export function OfferComparisons({ comparisons, stores, today }: OfferComparisonsProps) {
  if (comparisons.length === 0) {
    return <p className="py-8 text-center text-[13px] text-muted">Nenhum produto nos dois mercados com esse nome.</p>;
  }

  return (
    <ul className="grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
      {comparisons.map((comparison) => {
        const isTie = comparison.spread === 0;
        return (
          <li key={`${comparison.label}|${comparison.unit}`} className="flex min-w-0 flex-col gap-2.5 rounded-[16px] bg-sunken px-4 py-3.5">
            <span className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 text-[13.5px] font-semibold text-ink">{comparison.label}</span>
              <span className="flex-none text-[12px] text-faint">
                {isTie ? "mesmo preço" : `${Math.round(comparison.spread * 100)}% de diferença`}
              </span>
            </span>
            <ul className="flex flex-col gap-2">
              {comparison.offers.map((offer, index) => {
                const store = stores.find((item) => item.id === offer.storeId);
                const isBest = index === 0 && !isTie;
                return (
                  <li key={offer.storeId} className="flex items-start justify-between gap-3 text-[12.5px]">
                    <span className="min-w-0">
                      <span className={cn("flex items-center gap-1.5 font-semibold", isBest ? "text-good" : "text-ink")}>
                        {isBest && <Check className="h-3.5 w-3.5 flex-none" strokeWidth={2.6} aria-hidden />}
                        {store?.name}
                        {isBest && <span className="text-[11px]">mais barato</span>}
                      </span>
                      <span className="block text-[12px] text-faint">
                        {offer.name} · <OfferValidity until={offer.until} today={today} />
                      </span>
                    </span>
                    <span className="flex-none text-right">
                      <span className={cn("money block text-[13.5px] font-semibold", isBest ? "text-good" : "text-ink")}>
                        {formatCurrencyBRL(offer.unitPrice)}
                        <span className="text-[12px] font-normal text-faint">/{offer.unit}</span>
                      </span>
                      {offer.size !== 1 && (
                        <span className="money block text-[12px] text-faint">{formatCurrencyBRL(offer.price)} o pacote</span>
                      )}
                      <ClubPrice offer={offer} clubName={store?.clubName ?? null} />
                    </span>
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
