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
  mix?: WeekMix;
}

const toPercent = (value: number, scale: number) => `${(Math.max(0, value) / scale) * 100}%`;

/** O que se diz à direita da semana: o gasto (ou o que dá para gastar) e, embaixo, o que sobrou ou passou. */
function describe(week: HouseWeek, status: FoodWeekStatus, equal: number): { value: number; note: string; tone: string } {
  if (week.status === "future" && week.spent === 0) {
    if (status.share <= 0) return { value: 0, note: "a meta acabou", tone: "text-bad" };
    const isShrunk = round2(equal - status.share) > 0;
    return { value: status.share, note: isShrunk ? `eram ${formatCurrencyBRL(equal)}` : "pode gastar", tone: "text-muted" };
  }
  // Passar da parte não é estouro (vem das semanas seguintes); só passar da meta do mês fica em âmbar.
  if (status.over > 0) return { value: status.spent, note: `▲ estourou ${formatCurrencyBRL(status.over)}`, tone: "text-bad" };
  if (status.borrowed > 0) {
    return { value: status.spent, note: `+${formatCurrencyBRL(status.borrowed)} das próximas`, tone: "text-muted" };
  }
  if (status.left === 0) return { value: status.spent, note: "no limite", tone: "text-good" };
  const verb = week.status === "current" ? "cabem" : "sobrou";
  return { value: status.spent, note: `${verb} ${formatCurrencyBRL(status.left)}`, tone: "text-good" };
}

/** Uma semana numa linha: o nome e as datas, a barra contra a sua parte da meta e os valores. */
export function FoodWeekRow({ week, status, equal, scale, mix }: FoodWeekRowProps) {
  const isFuture = week.status === "future" && week.spent === 0;
  const isCurrent = week.status === "current";
  const { value, note, tone } = describe(week, status, equal);
  // As notas podem somar um pouco mais que a compra (desconto no cartão): a barra não passa do total.
  const uncovered = mix ? Math.max(0, round2(week.spent - mix.covered)) : 0;

  return (
    <li className="border-t border-line py-2.5">
      <div className="grid min-h-12 grid-cols-[5.25rem_minmax(0,1fr)_6.5rem] items-center gap-3 sm:grid-cols-[6.5rem_minmax(0,1fr)_7.75rem] sm:gap-[18px]">
        <span className="flex flex-col">
          <span className="text-[15px] font-semibold text-ink">
            Semana {week.number}
            {isCurrent && <span className="sr-only">, a de agora</span>}
          </span>
          <span className="text-[12.5px] text-muted sm:text-[13px]">
            {dayMonthLabel(week.start)} a {dayMonthLabel(week.end)}
          </span>
          {isCurrent && <span aria-hidden className="mt-0.5 self-start rounded-full bg-ink px-2 py-px text-[11px] font-bold text-on-ink">agora</span>}
        </span>

        <div aria-hidden className="relative h-[22px] rounded-[7px] bg-track">
          {/* O espaço da parte da semana, claro; o gasto preenche por cima. */}
          <span className="motion-size absolute inset-y-0 left-0 rounded-[7px] bg-parcel/20" style={{ width: toPercent(status.share, scale) }} />
          <span
            className="motion-size absolute inset-y-0 left-0 rounded-l-[7px] bg-parcel"
            style={{ width: toPercent(Math.min(status.spent, status.share), scale) }}
          />
          {/* O que veio das semanas seguintes, num verde mais claro: não é estouro. */}
          {status.borrowed > 0 && (
            <span
              className={cn("motion-size absolute inset-y-0 ml-0.5 bg-parcel/50", status.over === 0 && "rounded-r-[7px]")}
              style={{ left: toPercent(status.share, scale), width: toPercent(status.borrowed, scale) }}
            />
          )}
          {/* Só o que passou da meta do mês inteira é estouro: listrado âmbar. */}
          {status.over > 0 && (
            <span
              className="hatch-over motion-size absolute inset-y-0 ml-1 rounded-r-[7px] bg-bad/40"
              style={{ left: toPercent(status.share + status.borrowed, scale), width: toPercent(status.over, scale) }}
            />
          )}
          <span className="absolute -top-1 -bottom-1 w-[3px] -translate-x-1/2 rounded-[2px] bg-ink" style={{ left: toPercent(status.share, scale) }} />
        </div>

        <span className="flex flex-col text-right">
          <strong className={cn("money text-[15px]", isFuture ? "text-muted" : "text-ink")}>{formatCurrencyBRL(value)}</strong>
          <span className={cn("money text-[12.5px] leading-snug font-semibold", tone)}>{note}</span>
        </span>
      </div>

      {mix && (
        <div className="mt-2 flex flex-col gap-1.5">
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
