"use client";

import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { StoreOffer } from "@/services/offers.service";

/** Até quando o preço vale; o de hoje vai em destaque. */
export function OfferValidity({ until, today }: { until: string; today: string }) {
  const isLastDay = until === today;
  return (
    <span className={cn("flex-none", isLastDay && "font-semibold text-bad")}>
      {isLastDay ? "só hoje" : `até ${dayMonthLabel(until)}`}
    </span>
  );
}

/** O preço do cartão do mercado, quando é menor. */
export function ClubPrice({ offer, clubName }: { offer: StoreOffer; clubName: string | null }) {
  if (offer.clubPrice === undefined) return null;
  return (
    <span className="block text-[12px] text-good">
      {formatCurrencyBRL(offer.clubPrice)} com {clubName ?? "cartão do mercado"}
    </span>
  );
}
