import { ArrowDownRight, ArrowUpRight, ChartPie } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card, CardHeader } from "@/components/ui/card";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { AssetSummary } from "@/types/asset";

import { CLASS_INFO, formatChange, formatShare, formatSigned } from "./asset-format";

interface WealthCardProps {
  assets: AssetSummary;
  /** O dinheiro guardado a CDI, estimado no mês do calendário. */
  savings: number;
  className?: string;
}

/** Tudo o que há investido hoje e como se divide. */
export function WealthCard({ assets, savings, className }: WealthCardProps) {
  const total = round2(assets.value + savings);
  const slices = [
    ...assets.groups.map(({ assetClass, value }) => ({ id: assetClass, ...CLASS_INFO[assetClass], value })),
    ...(savings > 0 ? [{ id: "savings", label: "Guardado a CDI", color: "bg-slice-rest", value: savings }] : []),
  ];
  const isDown = assets.gain < 0;
  const Arrow = isDown ? ArrowDownRight : ArrowUpRight;

  return (
    <Card className={cn("@container", className)}>
      <CardHeader icon={ChartPie} title="Patrimônio" aside="hoje" />

      <div className="grid gap-6 @3xl:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] @3xl:gap-12">
        <div className="min-w-0">
          <p className="display text-[clamp(40px,5.6vw,68px)] leading-none tracking-[-0.045em] text-ink">
            <BigMoney value={total} />
          </p>
          {assets.invested > 0 && (
            <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3">
              <div>
                <dt className="text-[13px] text-muted">Investido em ativos</dt>
                <dd className="money text-[18px] font-semibold text-ink">{formatCurrencyBRL(assets.invested)}</dd>
              </div>
              <div>
                <dt className="text-[13px] text-muted">{isDown ? "Perda" : "Ganho"} nos ativos</dt>
                <dd
                  className={cn(
                    "money flex items-center gap-1 text-[18px] font-semibold",
                    isDown ? "text-bad" : "text-good"
                  )}
                >
                  <Arrow className="h-4 w-4 flex-none" aria-hidden />
                  {formatSigned(assets.gain)}
                  <span className="text-[13px] font-medium">({formatChange(assets.gain / assets.invested)})</span>
                </dd>
              </div>
            </dl>
          )}
          {assets.atCost > 0 && (
            <p className="mt-3 text-[12px] text-faint">
              {assets.atCost === 1 ? "1 ativo sem preço atual conta" : `${assets.atCost} ativos sem preço atual contam`} pelo
              preço médio: o ganho ou a perda dele{assets.atCost === 1 ? "" : "s"} não aparece.
            </p>
          )}
        </div>

        <div className="@container min-w-0 self-end">
          <div className="flex h-14 gap-[3px] overflow-hidden rounded-[14px]" aria-hidden>
            {slices.map((slice) => (
              <span
                key={slice.id}
                className={cn("min-w-1.5 basis-0 rounded-[5px]", slice.color)}
                style={{ flexGrow: slice.value }}
              />
            ))}
          </div>
          {/* A legenda traz todos os valores: nada depende só da cor. */}
          <ul className="mt-3 grid gap-x-8 @xl:grid-cols-2">
            {slices.map((slice) => (
              <li
                key={slice.id}
                className="grid grid-cols-[10px_minmax(0,1fr)_auto_2.5rem] items-center gap-2.5 py-1.5"
              >
                <span className={cn("h-2.5 w-2.5 rounded-[3px]", slice.color)} />
                <span className="truncate text-[14px] font-medium text-ink">{slice.label}</span>
                <span className="money text-right text-[14px] font-semibold text-ink">
                  {formatCurrencyBRL(slice.value)}
                </span>
                <span className="text-right text-[12px] text-muted">{formatShare(slice.value / total)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}
