"use client";

import { memo, useMemo, useState } from "react";
import { TrendingUp } from "lucide-react";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { Select } from "@/components/ui/select";
import { monthLabel, monthName } from "@/lib/month";
import { capitalize, cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import * as wealthService from "@/services/wealth-history.service";
import { ASSET_CLASSES } from "@/schemas/asset.schema";
import type { Asset } from "@/types/asset";
import type { Portfolio } from "@/types/investment";
import type { MonthKey } from "@/types/month";
import type { WealthFilter, WealthGrowth } from "@/types/portfolio-analysis";

import { useScrub } from "../_dashboard/use-scrub";
import { formatSigned } from "./asset-format";
import { GrowthChart } from "./growth-chart";
import { getKindOptions, KIND_PLACES } from "./wealth-kinds";

const YEAR = 12;
/** Quantos meses olhar; `all` vai até a primeira compra ou o primeiro saldo. */
const PERIODS = [
  { value: "6", label: "6 meses" },
  { value: "12", label: "12 meses" },
] as const;
const ALL_PERIOD = { value: "all", label: "Tudo" } as const;
type Period = (typeof PERIODS)[number]["value"] | typeof ALL_PERIOD.value;

function describeGrowth({ from, amount }: WealthGrowth, filter: WealthFilter): string {
  const place = filter === "all" ? "" : ` ${KIND_PLACES[filter]}`;
  if (from === null) return `Quanto você juntou${place}, mês a mês`;
  const name = monthLabel(from);
  if (amount === 0) return `Você tem${place} o mesmo que em ${name}`;
  return amount > 0
    ? `Você juntou mais ${formatCurrencyBRL(amount)}${place} desde ${name}`
    : `Você tem${place} ${formatCurrencyBRL(-amount)} a menos que em ${name}`;
}

/** Pelo que cada parte conta, só das que estão no gráfico. */
function describeBasis(filter: WealthFilter): string {
  if (filter === "reserve") return "A reserva entra pela estimativa do CDI.";
  if (filter !== "all") return "Os ativos entram pelo preço que você pagou.";
  return "Os ativos entram pelo preço que você pagou, e a reserva, pela estimativa do CDI.";
}

function Figure({ label, value, dot }: { label: string; value: string; dot?: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <dt className="flex items-center gap-2 text-[13px] text-muted">
        {dot && <span aria-hidden className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", dot)} />}
        {label}
      </dt>
      <dd className="money text-[17px] font-bold text-ink sm:text-[20px]">{value}</dd>
    </div>
  );
}

interface GrowthCardProps {
  assets: Asset[];
  portfolio: Portfolio;
  /** O último mês do gráfico: o escolhido no topo, sem passar do de hoje. */
  end: MonthKey;
  className?: string;
}

/**
 * O patrimônio mês a mês, por período e por tipo: os ativos, pelo que custaram, e a reserva por cima. A leitura fica num
 * lugar fixo acima do gráfico, no mês apontado ou no último, e serve de legenda.
 */
export const GrowthCard = memo(function GrowthCard(props: GrowthCardProps) {
  const { assets, portfolio, end, className } = props;
  const [pickedPeriod, setPickedPeriod] = useState<Period>("12");
  const [pickedFilter, setPickedFilter] = useState<WealthFilter>("all");

  const monthCount = useMemo(() => wealthService.countWealthMonths(assets, portfolio, end), [assets, portfolio, end]);
  const periods = monthCount > YEAR ? [...PERIODS, ALL_PERIOD] : PERIODS;
  const period = periods.some((option) => option.value === pickedPeriod) ? pickedPeriod : "12";
  const kinds = useMemo(() => {
    const owned = new Set(assets.filter((asset) => asset.operations.length > 0).map((asset) => asset.assetClass));
    return getKindOptions([
      ...(portfolio.items.length > 0 ? (["reserve"] as const) : []),
      ...ASSET_CLASSES.filter((assetClass) => owned.has(assetClass)),
    ]);
  }, [assets, portfolio]);
  const filter = kinds.some((option) => option.value === pickedFilter) ? pickedFilter : "all";

  const history = useMemo(() => {
    const shown = wealthService.filterWealth(assets, portfolio, filter);
    const count = period === "all" ? monthCount : Number(period);
    return wealthService.trimWealthHistory(wealthService.getWealthHistory(shown.assets, shown.portfolio, end, count));
  }, [assets, portfolio, filter, period, monthCount, end]);
  const growth = useMemo(() => wealthService.getWealthGrowth(history), [history]);

  const scrub = useScrub(history.length);
  const activeIndex = scrub.index ?? history.length - 1;
  const active = history[activeIndex];
  const previous = history[activeIndex - 1];
  // No mês em que a reserva entra, a diferença seria o saldo inteiro, e não o que se juntou nele.
  const change =
    active?.month === growth.reserveStart
      ? "reserva entrou"
      : active && previous
        ? formatSigned(round2(active.total - previous.total))
        : "–";

  return (
    <Card id="patrimonio-mes-a-mes" className={cn("@container flex flex-col gap-6", className)}>
      <CardTitle
        icon={TrendingUp}
        title={describeGrowth(growth, filter)}
        subtitle={describeBasis(filter)}
        aside={
          <div className="grid w-full grid-cols-[1fr_1.35fr] gap-2 @xl:w-auto @xl:grid-cols-[8rem_11.5rem]">
            <Select
              aria-label="Período da evolução"
              value={period}
              options={periods}
              onChange={(value) => setPickedPeriod(periods.find((option) => option.value === value)?.value ?? "12")}
            />
            <Select
              aria-label="Tipo de investimento na evolução"
              value={filter}
              options={kinds}
              onChange={(value) => setPickedFilter(kinds.find((option) => option.value === value)?.value ?? "all")}
            />
          </div>
        }
      />

      {active ? (
        <>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3 @2xl:grid-cols-4">
            <Figure label={capitalize(monthLabel(active.month))} value={formatCurrencyBRL(active.total)} />
            <Figure label="No mês" value={change} />
            {filter === "all" && (
              <>
                <Figure label="Ativos" value={formatCurrencyBRL(active.assetsAtCost)} dot="bg-slice-2" />
                <Figure label="Reserva" value={formatCurrencyBRL(active.reserve)} dot="bg-asset-reserve" />
              </>
            )}
          </dl>
          <GrowthChart history={history} activeIndex={activeIndex} scrub={scrub} />
        </>
      ) : (
        <p className="rounded-[20px] bg-sunken px-5 py-14 text-center text-[14px] text-muted">
          Você não tinha nada {filter === "all" ? "guardado" : KIND_PLACES[filter]} nesse período.
        </p>
      )}

      {growth.reserveStart && (
        <p className="text-[13px] text-muted">
          A reserva aparece a partir de {monthName(growth.reserveStart)}, o mês do primeiro saldo que você informou. A conta
          do título começa nele.
        </p>
      )}
    </Card>
  );
});
