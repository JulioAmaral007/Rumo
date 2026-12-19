"use client";

import { useMemo, useState } from "react";

import { FormField } from "@/components/forms/form-field";
import { CurrencyInput } from "@/components/ui/currency-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn, formatCurrencyBRL, parseCurrencyInput } from "@/lib/utils";
import { simulateMonth } from "@/services/landing-simulator.service";

import { CARD, CtaLink, SectionIntro, START_HREF, WRAP } from "./landing-ui";
import { SimulatorChart } from "./simulator-chart";

const HOURS_OPTIONS = [
  { value: 4, label: "4h" },
  { value: 6, label: "6h" },
  { value: 8, label: "8h" },
  { value: 10, label: "10h" },
] as const;

const DAYS_OPTIONS = [
  { value: 3, label: "3" },
  { value: 4, label: "4" },
  { value: 5, label: "5" },
  { value: 6, label: "6" },
] as const;

// Os padrões do app (R$ 24 a hora, 8h por dia) e contas perto das do exemplo do topo. Em centavos, como o campo guarda.
const DEFAULT_RATE_CENTS = "2400";
const DEFAULT_BILLS_CENTS = "295000";

/**
 * "Como funciona", mostrado em vez de explicado: um simulador, à moda da página de referência (visaomercado.com), em que
 * quem chega mexe nos próprios números e vê a conta aberta antes de criar conta. Nada é guardado.
 */
export function SimulatorSection() {
  const [rate, setRate] = useState(DEFAULT_RATE_CENTS);
  const [bills, setBills] = useState(DEFAULT_BILLS_CENTS);
  const [hoursPerDay, setHoursPerDay] = useState<(typeof HOURS_OPTIONS)[number]["value"]>(8);
  const [daysPerWeek, setDaysPerWeek] = useState<(typeof DAYS_OPTIONS)[number]["value"]>(5);

  const monthlyBills = parseCurrencyInput(bills);
  const hourlyRate = parseCurrencyInput(rate);
  const result = useMemo(
    () => simulateMonth({ hourlyRate, hoursPerDay, daysPerWeek, monthlyBills }),
    [hourlyRate, hoursPerDay, daysPerWeek, monthlyBills]
  );
  const isShort = result.surplus < 0;

  return (
    <section id="simular" className={`${WRAP} flex scroll-mt-6 flex-col gap-12 pb-14 pt-28`}>
      <SectionIntro
        eyebrow="Como funciona"
        title="Um toque por dia. O resto o Rumo calcula."
        aside="Você lança as horas do dia e o Rumo projeta o salário do mês, a sobra e o dia em que as contas ficam cobertas. Faça o teste com os seus números."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className={`${CARD} flex flex-col gap-5`}>
          <FormField label="Quanto vale a sua hora" htmlFor="sim-rate">
            <CurrencyInput id="sim-rate" value={rate} onValueChange={setRate} />
          </FormField>
          <div>
            <span className="eyebrow mb-1.5 block">Horas por dia</span>
            <SegmentedControl aria-label="Horas por dia" stretch options={HOURS_OPTIONS} value={hoursPerDay} onChange={setHoursPerDay} />
          </div>
          <div>
            <span className="eyebrow mb-1.5 block">Dias por semana</span>
            <SegmentedControl aria-label="Dias por semana" stretch options={DAYS_OPTIONS} value={daysPerWeek} onChange={setDaysPerWeek} />
          </div>
          <FormField label="Contas do mês (fixos e parcelas)" htmlFor="sim-bills">
            <CurrencyInput id="sim-bills" value={bills} onValueChange={setBills} />
          </FormField>
          <p className="m-0 mt-auto text-[13px] leading-normal text-faint">
            Simulação com a média de dias úteis de um mês. No app, a conta usa o seu calendário e as horas que você lança.
          </p>
        </div>

        <div className={`${CARD} flex flex-col gap-5`} aria-live="polite">
          <div className="flex flex-col gap-1">
            <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-muted">
              {isShort ? "Falta no mês" : "Sobra prevista no mês"}
            </span>
            <strong className={cn("display text-[clamp(44px,6vw,60px)] font-bold leading-none", isShort && "text-bad")}>
              {isShort ? "−" : ""}
              {formatCurrencyBRL(Math.abs(result.surplus))}
            </strong>
          </div>
          <p className="m-0 rounded-[14px] bg-sunken px-4 py-3 text-[14px] leading-normal text-muted">
            {formatCurrencyBRL(hourlyRate)} × {hoursPerDay}h × {result.workDays} dias ={" "}
            <strong className="text-ink">{formatCurrencyBRL(result.income)}</strong> de salário, menos{" "}
            <strong className="text-ink">{formatCurrencyBRL(monthlyBills)}</strong> de contas.
          </p>
          <SimulatorChart cumulative={result.cumulative} bills={monthlyBills} coverDay={result.coverDay} />
          <p className="m-0 text-[15px] leading-normal text-muted">
            <CoverSentence coverDay={result.coverDay} workDays={result.workDays} />{" "}
            {result.yearly > 0 && (
              <>
                Num ano assim, dá para juntar <strong className="text-ink">{formatCurrencyBRL(result.yearly)}</strong>.
              </>
            )}
            {isShort && result.daily > 0 && (
              <>
                Cobrir a diferença pede cerca de{" "}
                <strong className="text-ink">{Math.ceil(Math.abs(result.surplus) / hourlyRate)} horas</strong> a mais no
                mês.
              </>
            )}
          </p>
          <CtaLink href={START_HREF} className="self-start">
            Fazer essa conta com os meus dias
          </CtaLink>
        </div>
      </div>
    </section>
  );
}

interface CoverSentenceProps {
  coverDay: number | null;
  workDays: number;
}

function CoverSentence({ coverDay, workDays }: CoverSentenceProps) {
  if (coverDay === 0) return <>Sem contas, tudo o que entra é sobra.</>;
  if (coverDay === null) return <>Nesse ritmo, o salário não chega às contas do mês.</>;
  return (
    <>
      As contas ficam cobertas no <strong className="text-ink">{coverDay}º dia trabalhado</strong>, de {workDays}. Daí em
      diante, o que entra é sobra.
    </>
  );
}
