"use client";

import { ExternalLink } from "lucide-react";

import { formatCurrencyBRL } from "@/lib/utils";
import { matchesQuery, type OfferStore } from "@/services/offers.service";
import { PRODUCT_GROUP_LABELS, PRODUCT_GROUPS } from "@/services/product-group.service";

import { ClubPrice, OfferValidity } from "./offer-price";

interface OfferListProps {
  store: OfferStore;
  query: string;
  today: string;
}

/** O encarte de um mercado, separado por tipo de produto. */
export function OfferList({ store, query, today }: OfferListProps) {
  const offers = store.offers.filter((offer) => matchesQuery(offer.name, query));

  return (
    <div className="flex flex-col gap-4">
      <p className="text-[12.5px] text-muted">
        {store.name}, {store.place}.{" "}
        <a href={store.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-ink underline">
          Ver o encarte
          <ExternalLink className="h-3 w-3" aria-hidden />
        </a>
      </p>

      {offers.length === 0 && <p className="py-6 text-center text-[13px] text-muted">Nada com esse nome no encarte.</p>}

      {PRODUCT_GROUPS.map((group) => {
        const inGroup = offers.filter((offer) => offer.group === group);
        if (inGroup.length === 0) return null;
        return (
          <section key={group} className="flex flex-col gap-1.5">
            <h3 className="eyebrow">{PRODUCT_GROUP_LABELS[group]}</h3>
            <ul className="grid gap-x-8 @2xl:grid-cols-2 @5xl:grid-cols-3">
              {inGroup.map((offer) => (
                <li key={offer.name} className="flex items-start justify-between gap-3 border-b border-line py-2.5 text-[12.5px]">
                  <span className="min-w-0">
                    <span className="block text-ink">{offer.name}</span>
                    <span className="text-[12px] text-faint">
                      <OfferValidity until={offer.until} today={today} />
                      {offer.size !== 1 && ` · ${formatCurrencyBRL(offer.unitPrice)}/${offer.unit}`}
                    </span>
                  </span>
                  <span className="flex-none text-right">
                    <span className="money block font-semibold text-ink">
                      {formatCurrencyBRL(offer.price)}
                      {offer.size === 1 && <span className="text-[12px] font-normal text-faint">/{offer.unit}</span>}
                    </span>
                    <ClubPrice offer={offer} clubName={store.clubName} />
                  </span>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}
