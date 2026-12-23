"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

import { cn } from "@/lib/utils";
import { simulateMonth } from "@/services/landing-simulator.service";

import { EXAMPLE, EXAMPLE_MONTH } from "./landing-data";
import { PANEL_TITLE, PILL_LINK, START_HREF, formatWhole } from "./landing-ui";
import { MonthComparison } from "./month-comparison";
import { SimulatorResultPanel } from "./simulator-result";

interface SliderProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  text: string;
  onChange: (value: number) => void;
}

function Slider({ id, label, value, min, max, step, text, onChange }: SliderProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[15px] font-medium">
          {label}
        </label>
        <output htmlFor={id} className="whitespace-nowrap text-[25px] font-bold leading-[1.1] tracking-[-0.03em]">
          {text}
        </output>
      </div>
      <input
        id={id}
        type="range"
        className="landing-range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </div>
  );
}

/**
 * "Faça a conta do seu mês": três controles e, ao lado, o calendário do mês de exemplo respondendo. Embaixo, o mesmo
 * dia de trabalho em meses diferentes. Nada é guardado.
 */
export function MonthSimulator() {
  const [hourlyRate, setHourlyRate] = useState<number>(EXAMPLE.hourlyRate);
  const [hoursPerDay, setHoursPerDay] = useState<number>(EXAMPLE.hoursPerDay);
  const [monthlyBills, setMonthlyBills] = useState<number>(EXAMPLE.bills);
  const result = useMemo(
    () => simulateMonth({ month: EXAMPLE_MONTH, hourlyRate, hoursPerDay, monthlyBills }),
    [hourlyRate, hoursPerDay, monthlyBills]
  );

  return (
    <>
      <div className="mt-8 grid gap-5 sm:mt-11 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <SimulatorResultPanel result={result} bills={monthlyBills} />
        <div className="lime-scope flex min-w-0 flex-col gap-6 rounded-[24px] bg-lime px-[18px] py-[22px] text-ink max-lg:order-first sm:rounded-[28px] sm:p-8">
          <h2 className={cn(PANEL_TITLE, "sm:text-[28px]")}>Faça a conta do seu mês</h2>
          <Slider id="sim-rate" label="Quanto ganha por hora" min={10} max={150} step={1} value={hourlyRate} text={`R$ ${hourlyRate}`} onChange={setHourlyRate} />
          <Slider id="sim-hours" label="Horas por dia" min={2} max={12} step={0.5} value={hoursPerDay} text={`${String(hoursPerDay).replace(".", ",")}h`} onChange={setHoursPerDay} />
          <Slider id="sim-bills" label="Contas do mês" min={500} max={12000} step={20} value={monthlyBills} text={formatWhole(monthlyBills)} onChange={setMonthlyBills} />
          <div className="mt-auto flex flex-col gap-3 pt-1.5">
            <Link href={START_HREF} className={cn(PILL_LINK, "h-[60px] bg-ink text-[16px] text-on-ink")}>
              Quero ver o meu
            </Link>
            <span className="text-[14px]">Arraste para mudar. O calendário acompanha.</span>
          </div>
        </div>
      </div>
      <MonthComparison daily={result.daily} />
    </>
  );
}
