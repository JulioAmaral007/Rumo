import { Check } from "lucide-react";

import { cn } from "@/lib/utils";
import { SURPLUS_BUCKET_LABELS } from "@/services/surplus.service";

import { FeatureCard, Legend } from "./feature-card";
import { BIG_CALENDAR, FORECAST_MONTHS, INSTALLMENTS, LANDING_BILLS, NORMAL_DAY } from "./landing-data";

export function CalendarFeature() {
  return (
    <FeatureCard area="cal" question="Quanto já entrou?" title="Ganhos por dia" aside="14 de 22 lançados">
      <div aria-hidden className="grid grid-cols-7 gap-[5px]">
        {BIG_CALENDAR.map((cell) => {
          const fill = typeof cell.value === "number" ? Math.min(100, Math.round((cell.value / NORMAL_DAY) * 100)) : 0;
          return (
            <div
              key={cell.date}
              className={cn(
                "relative h-[46px] overflow-hidden rounded-[10px]",
                cell.kind === "weekend" && "border border-dashed border-planned",
                cell.kind === "logged" && "bg-sunken",
                cell.kind === "today" && "border-2 border-ink bg-surface",
                cell.kind === "planned" && "border border-dashed border-faint/50 bg-surface",
                cell.kind === "early" && "border border-line bg-surface"
              )}
            >
              {fill > 0 && (
                <div className={cn("absolute inset-x-0 bottom-0", fill >= 100 ? "bg-lime" : "bg-cell-fill")} style={{ height: `${fill}%` }} />
              )}
              <span className={cn("absolute left-[7px] top-[5px] text-[10px]", fill >= 100 ? "text-on-lime" : "text-faint")}>
                {cell.date}
              </span>
              <span
                className={cn(
                  "absolute bottom-[5px] right-[7px] text-[11px] font-bold",
                  cell.kind === "planned" ? "text-faint" : fill >= 100 ? "text-on-lime" : "text-ink"
                )}
              >
                {cell.kind === "today" ? "hoje" : cell.kind === "planned" ? NORMAL_DAY : cell.value}
              </span>
            </div>
          );
        })}
      </div>
      <span className="text-[14px] leading-normal text-muted">
        Dias abaixo do normal aparecem pela metade. Você vê na hora quantas horas faltam para fechar o plano.
      </span>
    </FeatureCard>
  );
}

export function BillsFeature() {
  return (
    <FeatureCard area="bills" question="O que falta pagar?" title="Contas do mês" aside="vencem em 10/01">
      <ul aria-hidden className="m-0 flex list-none flex-col p-0">
        {LANDING_BILLS.map((bill) => (
          <li key={bill.name} className="grid grid-cols-[22px_1fr_auto] items-center gap-3 border-b border-line py-[11px]">
            <span
              className={cn(
                "grid h-5 w-5 place-items-center rounded-[6px]",
                bill.isPaid ? "bg-lime text-on-lime" : "border-[1.5px] border-planned bg-surface"
              )}
            >
              {bill.isPaid && <Check className="h-3 w-3" strokeWidth={3} />}
            </span>
            <span className="flex flex-col">
              <span className={cn("text-[14px] font-semibold", bill.isPaid && "text-faint line-through")}>{bill.name}</span>
              <span className="text-[12px] text-faint">{bill.kind}</span>
            </span>
            <strong className={cn("money text-[14px]", bill.isPaid && "text-faint")}>{bill.value}</strong>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex justify-between gap-3 text-[14px]">
        <span className="text-muted">2 de 11 pagas</span>
        <strong>Falta pagar R$ 2.789,97</strong>
      </div>
    </FeatureCard>
  );
}

export function InstallmentsFeature() {
  return (
    <FeatureCard area="inst" question="Quando fico livre?" title="Quando as parcelas acabam">
      <div className="flex flex-col gap-0.5">
        <span className="text-[13px] text-muted">Livre de parcelas em</span>
        <span className="display text-[44px] font-bold leading-[1.05]">nov/27</span>
      </div>
      {INSTALLMENTS.map((purchase) => (
        <div key={purchase.name} className="flex flex-col gap-1.5">
          <div className="flex justify-between text-[13px]">
            <span className="font-semibold">{purchase.name}</span>
            <span className="text-muted">{purchase.end}</span>
          </div>
          <div aria-hidden className="grid grid-cols-12 gap-[3px]">
            {Array.from({ length: 12 }, (_, slot) => (
              <span
                key={slot}
                className={cn(
                  "h-1.5 rounded-[3px]",
                  slot < purchase.paid ? "bg-parcel/35" : slot < purchase.total ? "bg-parcel" : "bg-line"
                )}
              />
            ))}
          </div>
        </div>
      ))}
    </FeatureCard>
  );
}

export function ForecastFeature() {
  const scale = Math.max(...FORECAST_MONTHS.map((month) => month.fixed + month.installments + month.surplus));
  return (
    <FeatureCard
      area="forecast"
      question="Quanto dá para juntar?"
      title="Os próximos 12 meses"
      aside={
        <>
          Até nov/27, <strong className="text-ink">R$ 17.964</strong>
        </>
      }
    >
      <div aria-hidden className="grid min-h-[200px] flex-1 grid-cols-12 items-end gap-1.5 sm:gap-2">
        {FORECAST_MONTHS.map((month) => {
          const total = month.fixed + month.installments + month.surplus;
          return (
            <div key={month.name} className="flex h-full flex-col items-stretch justify-end gap-1.5">
              <span className="text-center text-[10px] font-bold text-good">{(month.surplus / 1000).toFixed(1).replace(".", ",")}k</span>
              <div className="flex flex-col gap-0.5" style={{ height: `${Math.round((total / scale) * 85)}%` }}>
                <div className="rounded-b-[2px] rounded-t-[6px] bg-lime" style={{ flex: `${month.surplus} 1 0px` }} />
                {month.installments > 0 && <div className="rounded-[2px] bg-parcel" style={{ flex: `${month.installments} 1 0px` }} />}
                <div className="rounded-b-[6px] rounded-t-[2px] bg-accent" style={{ flex: `${month.fixed} 1 0px` }} />
              </div>
              <span className="text-center text-[11px] text-muted">{month.name}</span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-[18px] gap-y-1.5 text-[12px] text-muted">
        <Legend color="bg-accent" label="Fixos" />
        <Legend color="bg-parcel" label="Parcelas" />
        <Legend color="bg-lime" label="Sobra" />
      </div>
    </FeatureCard>
  );
}

// A divisão de quem ainda está montando a reserva (`SPLITS.start` em surplus.service.ts), sobre R$ 1.090,83.
const SURPLUS_EXAMPLE = [
  { name: SURPLUS_BUCKET_LABELS.reserve, share: "70%", value: "R$ 763,58" },
  { name: SURPLUS_BUCKET_LABELS.buffer, share: "20%", value: "R$ 218,17" },
  { name: SURPLUS_BUCKET_LABELS.free, share: "10%", value: "R$ 109,08" },
] as const;

export function SurplusFeature() {
  return (
    <FeatureCard area="sobra" question="E o que sobrou?" title="O que fazer com a sobra" isLime>
      <span className="text-[14px] leading-normal">
        Para os <strong>R$ 1.090,83</strong> de dezembro, o foco é completar 3 meses de reserva.
      </span>
      <ul className="m-0 flex list-none flex-col gap-2 p-0 text-[13px]">
        {SURPLUS_EXAMPLE.map((slice) => (
          <li key={slice.name} className="flex justify-between gap-3 border-b border-on-lime/15 pb-2">
            <span>
              {slice.name} <span className="text-on-lime/70">{slice.share}</span>
            </span>
            <strong className="money">{slice.value}</strong>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex flex-col gap-1.5">
        <div aria-hidden className="h-2.5 overflow-hidden rounded-full bg-on-lime/15">
          <div className="h-full w-1/2 rounded-full bg-on-lime" />
        </div>
        <span className="text-[13px] font-semibold">Reserva: R$ 3.611,89 de R$ 7.270,05</span>
      </div>
    </FeatureCard>
  );
}
