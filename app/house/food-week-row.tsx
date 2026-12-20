"use client";

import { dayMonthLabel } from "@/lib/month";
import { cn, formatCurrencyBRL, round2 } from "@/lib/utils";
import type { FoodWeekStatus, HouseWeek } from "@/services/house-summary.service";
import { PRODUCT_GROUP_LABELS } from "@/services/product-group.service";
import type { WeekMix } from "@/services/receipt-products.service";

import { GroupBar } from "./group-bar";
import { PRODUCT_GROUP_META } from "./product-group-meta";

interface FoodWeekRowProps {
  week: HouseWeek;
  status: FoodWeekStatus;
  /** A parte de cada semana se ninguém tivesse passado da sua: mostra quando uma semana futura ficou menor. */
  equal: number;
  /** O valor que ocupa a barra inteira, igual em todas as semanas para elas se compararem. */
  scale: number;
  isLast: boolean;
  mix?: WeekMix;
}

const toPercent = (value: number, scale: number) => `${(Math.max(0, value) / scale) * 100}%`;

/** Uma semana: o que gastou contra a sua parte da meta, dito em palavras ("cabem mais", "passou"). */
export function FoodWeekRow({ week, status, equal, scale, isLast, mix }: FoodWeekRowProps) {
  const isFuture = week.status === "future" && week.spent === 0;
  const isCurrent = week.status === "current";
  const shrunk = round2(equal - status.share) > 0;
  // As notas podem somar um pouco mais que a compra (desconto no cartão): a barra não passa do total.
  const uncovered = mix ? Math.max(0, round2(week.spent - mix.covered)) : 0;

  return (
    <li className="flex flex-col gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[13px]">
        <span>
          <strong className="text-[14px] text-ink">Semana {week.number}</strong>{" "}
          <span className="text-faint">
            {dayMonthLabel(week.start)} a {dayMonthLabel(week.end)}
          </span>
          {isCurrent && <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] font-bold text-on-ink">agora</span>}
        </span>
        <WeekVerdict status={status} isFuture={isFuture} isCurrent={isCurrent} />
      </div>

      <div aria-hidden className="relative h-3 rounded-full bg-sunken">
        {/* O espaço da parte da semana, claro; o gasto preenche por cima. */}
        <span className="absolute inset-y-0 left-0 rounded-full bg-parcel/20 motion-size" style={{ width: toPercent(status.share, scale) }} />
        <span
          className="absolute inset-y-0 left-0 rounded-l-full bg-parcel motion-size"
          style={{ width: toPercent(Math.min(status.spent, status.share), scale) }}
        />
        {/* O que veio das semanas seguintes, num verde mais claro: não é estouro. */}
        {status.borrowed > 0 && (
          <span
            className={cn("absolute inset-y-0 ml-0.5 bg-parcel/50 motion-size", status.over === 0 && "rounded-r-full")}
            style={{ left: toPercent(status.share, scale), width: toPercent(status.borrowed, scale) }}
          />
        )}
        {/* Só o que passou da meta do mês inteira é estouro: listrado âmbar. */}
        {status.over > 0 && (
          <span
            className="hatch-over absolute inset-y-0 ml-1 rounded-r-full bg-bad/40 motion-size"
            style={{ left: toPercent(status.share + status.borrowed, scale), width: toPercent(status.over, scale) }}
          />
        )}
        <span className="absolute -top-1 h-5 w-0.5 bg-ink" style={{ left: toPercent(status.share, scale) }} />
      </div>

      {status.borrowed > 0 && !isLast && (
        <p className="text-[12px] text-muted">
          Os {formatCurrencyBRL(status.borrowed)} a mais vieram das semanas seguintes, que ficaram menores.
        </p>
      )}
      {status.over > 0 && (
        <p className="text-[12px] font-semibold text-bad">▲ {formatCurrencyBRL(status.over)} passaram da meta do mês.</p>
      )}
      {isFuture && shrunk && status.share > 0 && (
        <p className="text-[12px] text-muted">
          Eram {formatCurrencyBRL(equal)}: ficou menor porque uma semana antes passou da parte dela.
        </p>
      )}

      {mix && (
        <div className="mt-1 flex flex-col gap-1.5">
          <GroupBar groups={mix.groups} rest={uncovered} />
          <ul className="flex flex-wrap gap-x-3 gap-y-1 text-[12px] text-muted">
            {mix.groups.map((group) => (
              <li key={group.group} className="flex items-center gap-1.5">
                <span aria-hidden className={cn("h-2 w-2 flex-none rounded-[2px]", PRODUCT_GROUP_META[group.group].fill)} />
                {PRODUCT_GROUP_LABELS[group.group]}{" "}
                <span className="money font-semibold text-ink">{formatCurrencyBRL(group.spent)}</span>
              </li>
            ))}
            {uncovered > 0 && (
              <li className="flex items-center gap-1.5 text-faint">
                <span aria-hidden className="h-2 w-2 flex-none rounded-[2px] bg-sunken ring-1 ring-line" />
                Sem nota <span className="money font-semibold">{formatCurrencyBRL(uncovered)}</span>
              </li>
            )}
          </ul>
        </div>
      )}
    </li>
  );
}

interface WeekVerdictProps {
  status: FoodWeekStatus;
  isFuture: boolean;
  isCurrent: boolean;
}

/** À direita do nome: quanto pode gastar (semana que não chegou) ou "gastou X de Y" e o que sobrou ou passou. */
function WeekVerdict({ status, isFuture, isCurrent }: WeekVerdictProps) {
  if (isFuture) {
    return status.share > 0 ? (
      <span className="text-muted">
        pode gastar <strong className="money text-ink">{formatCurrencyBRL(status.share)}</strong>
      </span>
    ) : (
      <span className="font-semibold text-bad">a meta do mês acabou</span>
    );
  }
  // Passar da parte não é estouro (vem das semanas seguintes); só passar da meta do mês fica em âmbar.
  const tail =
    status.over > 0
      ? `▲ estourou ${formatCurrencyBRL(status.over)}`
      : status.borrowed > 0
        ? `+${formatCurrencyBRL(status.borrowed)} das próximas`
        : status.left === 0
          ? "no limite"
          : `${isCurrent ? "cabem mais" : "sobrou"} ${formatCurrencyBRL(status.left)}`;
  const tone = status.over > 0 ? "text-bad" : status.borrowed > 0 ? "text-muted" : "text-good";
  return (
    <span className="text-muted">
      <strong className="money text-ink">{formatCurrencyBRL(status.spent)}</strong> de {formatCurrencyBRL(status.share)}{" "}
      <span className={cn("money font-semibold", tone)}>· {tail}</span>
    </span>
  );
}
