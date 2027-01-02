/**
 * As ofertas dos mercados de Sombrio, lidas dos encartes e guardadas em `lib/offers/` (não passam pelo banco): o que
 * ainda vale hoje e onde o mesmo produto sai mais barato.
 */
import type { z } from "zod";

import offersFile from "@/lib/offers/sombrio-offers.json";
import { round2 } from "@/lib/utils";
import { offersFileSchema } from "@/schemas/offers.schema";

import { normalizeProductName } from "./product-group.service";

export type OffersFile = z.infer<typeof offersFileSchema>;
type Store = OffersFile["stores"][number];

export type StoreOffer = Store["offers"][number] & {
  storeId: string;
  /** O preço de 1 kg, 1 litro ou 1 unidade: é ele que compara embalagens diferentes. */
  unitPrice: number;
};

export interface OfferStore {
  id: string;
  name: string;
  place: string;
  url: string;
  clubName: string | null;
  /** Só as que ainda valem. */
  offers: StoreOffer[];
}

export interface OfferComparison {
  label: string;
  unit: StoreOffer["unit"];
  /** Uma por mercado, da mais barata para a mais cara. */
  offers: StoreOffer[];
  /** Quanto o mais caro custa a mais que o mais barato (0,2 é 20%). Zero é o mesmo preço. */
  spread: number;
}

export interface TodayOffers {
  researchedAt: string;
  stores: OfferStore[];
  comparisons: OfferComparison[];
}

/** O mesmo produto em dois mercados ou mais, pela maior diferença. De cada mercado vale o mais barato por unidade. */
export function compareOffers(offers: StoreOffer[]): OfferComparison[] {
  const matches = new Map<string, Map<string, StoreOffer>>();
  for (const offer of offers) {
    if (!offer.match) continue;
    // Quilo não se compara com unidade: cada unidade forma o seu grupo.
    const key = `${offer.match}|${offer.unit}`;
    const byStore = matches.get(key) ?? new Map<string, StoreOffer>();
    const current = byStore.get(offer.storeId);
    if (!current || offer.unitPrice < current.unitPrice) byStore.set(offer.storeId, offer);
    matches.set(key, byStore);
  }

  return [...matches.values()]
    .flatMap((byStore): OfferComparison[] => {
      const sorted = [...byStore.values()].sort((a, b) => a.unitPrice - b.unitPrice);
      const cheapest = sorted[0];
      const dearest = sorted.at(-1);
      if (!cheapest?.match || !dearest || sorted.length < 2) return [];
      const spread = (dearest.unitPrice - cheapest.unitPrice) / cheapest.unitPrice;
      return [{ label: cheapest.match, unit: cheapest.unit, offers: sorted, spread }];
    })
    .sort((a, b) => b.spread - a.spread || a.label.localeCompare(b.label));
}

export function getOffersOn(file: OffersFile, today: string): TodayOffers {
  const stores = file.stores.map((store): OfferStore => ({
    id: store.id,
    name: store.name,
    place: store.place,
    url: store.url,
    clubName: store.clubName ?? null,
    offers: store.offers
      .filter((offer) => offer.until >= today)
      .map((offer) => ({ ...offer, storeId: store.id, unitPrice: round2(offer.price / offer.size) })),
  }));
  return { researchedAt: file.researchedAt, stores, comparisons: compareOffers(stores.flatMap((store) => store.offers)) };
}

/** Um arquivo mal escrito não derruba a casa: o card some. */
export function getTodayOffers(today: string): TodayOffers | null {
  const parsed = offersFileSchema.safeParse(offersFile);
  if (!parsed.success) {
    console.error("[service:offers]", parsed.error);
    return null;
  }
  return getOffersOn(parsed.data, today);
}

/** Todas as palavras digitadas no nome, sem acento nem caixa. */
export function matchesQuery(name: string, query: string): boolean {
  const normalized = normalizeProductName(name);
  return normalizeProductName(query)
    .split(" ")
    .every((word) => normalized.includes(word));
}
