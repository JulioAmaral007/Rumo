"use client";

import { useState } from "react";

import { cn } from "@/lib/utils";
import { SURPLUS_BUCKET_LABELS } from "@/services/surplus.service";
import { getWorkDates } from "@/services/landing-simulator.service";

import { EXAMPLE, EXAMPLE_DAILY, EXAMPLE_LOGGED_DAYS, EXAMPLE_MONTH } from "./landing-data";
import { PANEL, SectionHead, WRAP, formatWhole } from "./landing-ui";

const WORK_DAYS = getWorkDates(EXAMPLE_MONTH).length;
// A divisão que o app sugere para quem já tem de 1 a 6 meses de reserva, sobre a sobra do exemplo (R$ 2.100).
const SPLIT = [
  { bucket: "reserve", value: 1470 },
  { bucket: "invest", value: 420 },
  { bucket: "free", value: 210 },
] as const;

const DEMO = "flex flex-col gap-2.5 rounded-[22px] bg-sunken p-6 lg:min-h-[332px]";

function Caption({ title, text }: { title: string; text: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="m-0 text-[19px] font-bold leading-tight tracking-[-0.02em]">{title}</h3>
      <p className="m-0 text-[15px] text-muted">{text}</p>
    </div>
  );
}

/** "Como funciona" em três telas de exemplo: lançar o dia, ver o mês e decidir a sobra. */
export function DailySection() {
  const [isLogged, setIsLogged] = useState(false);
  const logged = EXAMPLE_LOGGED_DAYS + (isLogged ? 1 : 0);
  const earned = logged * EXAMPLE_DAILY;

  return (
    <section className={WRAP}>
      <SectionHead
        id="como"
        title="Um lançamento por dia."
        lead={`O resto o Rumo calcula. Aqui o exemplo é de quem ganha R$ ${EXAMPLE.hourlyRate} por hora e tem ${formatWhole(EXAMPLE.bills)} de contas.`}
      />
      <div className={cn(PANEL, "grid gap-9 md:grid-cols-2 lg:grid-cols-3 lg:py-10")}>
        <div className="flex flex-col gap-5">
          <div className={cn(DEMO, "flex-1")}>
            <span className="text-[15px] font-medium text-muted">Quarta, 16/12</span>
            <span className="text-[20px] font-bold tracking-[-0.02em]">Como foi o trabalho hoje?</span>
            <div className="mt-auto flex items-end gap-2">
              {["Manhã", "Tarde"].map((label) => (
                <span key={label} className="flex flex-1 flex-col gap-1">
                  <span className="text-[12.5px] text-muted">{label}</span>
                  <span className="flex h-12 items-center rounded-[14px] bg-surface px-3.5 text-[15px] font-semibold">
                    {EXAMPLE.hoursPerDay / 2}h
                  </span>
                </span>
              ))}
              <button
                type="button"
                onClick={() => setIsLogged((current) => !current)}
                aria-pressed={isLogged}
                className="h-12 cursor-pointer rounded-[14px] bg-ink px-4 text-[14px] font-bold text-on-ink transition hover:opacity-90 active:scale-[0.98]"
              >
                {isLogged ? "Salvo" : "Salvar"}
              </button>
            </div>
            <span className="text-[13px] text-muted">
              {isLogged ? "Dia lançado: " : "Vale "}
              <strong className="money font-bold text-ink">+ {formatWhole(EXAMPLE_DAILY)}</strong>
            </span>
          </div>
          <Caption title="Lance o dia" text="Digite as horas da manhã e da tarde, ou deixe o cronômetro contar." />
        </div>
        <div className="flex flex-col gap-5">
          <div className={cn(DEMO, "flex-1")} aria-live="polite">
            <span className="text-[15px] font-medium text-muted">Já ganhou</span>
            <span className="money text-[36px] font-bold leading-none tracking-[-0.04em]">{formatWhole(earned)}</span>
            <div className="mt-auto flex flex-col gap-2.5">
              <span aria-hidden className="flex h-[30px] gap-1">
                {Array.from({ length: WORK_DAYS }, (_, index) => (
                  <span key={index} className={cn("flex-1 rounded-[4px] transition-colors", index < logged ? "bg-accent" : "bg-track")} />
                ))}
              </span>
              <span className="text-[15px]">
                {logged} de {WORK_DAYS} dias. Faltam <strong>{formatWhole(EXAMPLE.bills - earned)}</strong> para as contas.
              </span>
            </div>
          </div>
          <Caption title="Veja o mês inteiro" text="A previsão muda na hora, com o que já entrou e o que ainda falta trabalhar." />
        </div>
        <div className="flex flex-col gap-5 md:max-lg:col-span-2">
          <div className={cn(DEMO, "flex-1")}>
            <span className="pb-2 text-[15px] font-medium text-muted">Dos R$ 2.100 que sobram</span>
            {SPLIT.map((slice) => (
              <div key={slice.bucket} className="flex items-baseline justify-between gap-3 border-t border-line py-3 text-[15px]">
                <span>{SURPLUS_BUCKET_LABELS[slice.bucket]}</span>
                <strong className="money font-bold">{formatWhole(slice.value)}</strong>
              </div>
            ))}
          </div>
          <Caption title="Decida a sobra" text="Antes de o dinheiro sumir, o Rumo sugere uma divisão conforme o tamanho da sua reserva." />
        </div>
      </div>
    </section>
  );
}
