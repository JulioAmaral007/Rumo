"use client";

import { memo, useState } from "react";
import { BadgePercent, Search } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { matchesQuery, type TodayOffers } from "@/services/offers.service";

import { OfferComparisons } from "./offer-comparisons";
import { OfferList } from "./offer-list";

const COMPARE = "compare";

interface OffersCardProps {
  offers: TodayOffers;
  today: string;
  className?: string;
}

/** As ofertas do dia dos mercados de Sombrio: o mesmo produto lado a lado, ou o encarte de cada um. */
export const OffersCard = memo(function OffersCard({ offers, today, className }: OffersCardProps) {
  const [view, setView] = useState<string>(COMPARE);
  const [query, setQuery] = useState("");

  const options = [{ value: COMPARE, label: "Comparar" }, ...offers.stores.map((store) => ({ value: store.id, label: store.name }))];
  const store = offers.stores.find((item) => item.id === view);
  const comparisons = offers.comparisons.filter(
    (comparison) => matchesQuery(comparison.label, query) || comparison.offers.some((offer) => matchesQuery(offer.name, query))
  );
  const hasOffers = offers.stores.some((item) => item.offers.length > 0);

  return (
    <Card className={cn("@container flex flex-col gap-4", className)}>
      <CardTitle
        icon={BadgePercent}
        title="Ofertas de hoje em Sombrio"
        subtitle={`Lidas dos encartes em ${dayMonthLabel(offers.researchedAt)}. Confira o preço na gôndola.`}
      />

      {!hasOffers ? (
        <p className="py-8 text-center text-[13px] text-muted">
          As ofertas guardadas já venceram. Peça ao Claude para verificar as de hoje.
        </p>
      ) : (
        <>
          <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-center @2xl:justify-between">
            <SegmentedControl aria-label="O que ver das ofertas" options={options} value={view} onChange={setView} />
            <Input
              type="search"
              icon={Search}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Procurar produto"
              aria-label="Procurar produto nas ofertas"
              wrapperClassName="@2xl:w-72"
            />
          </div>

          <div className="scroll-pill max-h-[32rem] overflow-y-auto pr-3">
            {store ? (
              <OfferList store={store} query={query} today={today} />
            ) : (
              <OfferComparisons comparisons={comparisons} stores={offers.stores} today={today} />
            )}
          </div>
        </>
      )}
    </Card>
  );
});
