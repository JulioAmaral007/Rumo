import Link from "next/link";

import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { SimulatorResult } from "@/services/landing-simulator.service";

import { PANEL_TITLE, PILL_LINK, START_HREF, formatWhole } from "./landing-ui";
import { STAGE_CARD } from "./map-stage";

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
    <div className="flex flex-col gap-0.5">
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

function getMessage({ coverDate, daysLeft }: SimulatorResult): string {
  if (coverDate === null) return "Neste ritmo, o mês não paga as contas.";
  if (daysLeft === 0) return "O mês inteiro vai para as contas.";
  return `Até ${dayMonthLabel(coverDate)}, o trabalho paga as contas. Depois, é seu.`;
}

export interface CalculatorValues {
  hourlyRate: number;
  hoursPerDay: number;
  monthlyBills: number;
}

interface MonthCalculatorProps {
  values: CalculatorValues;
  result: SimulatorResult;
  onChange: (change: Partial<CalculatorValues>) => void;
}

/** "Faça a conta do seu mês": três controles, e o caminho do mapa acompanha. Nada é guardado. */
export function MonthCalculator({ values, result, onChange }: MonthCalculatorProps) {
  const { hourlyRate, hoursPerDay, monthlyBills } = values;
  return (
    <div className={cn(STAGE_CARD, "lime-scope bg-lime text-ink")}>
      <h2 className={cn(PANEL_TITLE, "sm:text-[28px]")}>Faça a conta do seu mês</h2>
      <Slider id="sim-rate" label="Quanto ganha por hora" min={10} max={150} step={1} value={hourlyRate} text={`R$\u00a0${hourlyRate}`} onChange={(value) => onChange({ hourlyRate: value })} />
      <Slider id="sim-hours" label="Horas por dia" min={2} max={12} step={0.5} value={hoursPerDay} text={`${String(hoursPerDay).replace(".", ",")}h`} onChange={(value) => onChange({ hoursPerDay: value })} />
      <Slider id="sim-bills" label="Contas do mês" min={500} max={12000} step={20} value={monthlyBills} text={formatWhole(monthlyBills)} onChange={(value) => onChange({ monthlyBills: value })} />
      <p aria-live="polite" className="m-0 border-t sm:min-h-[4.1em] border-line pt-5 text-[16px] font-bold leading-[1.35] tracking-[-0.01em]">
        {getMessage(result)}
      </p>
      <Link href={START_HREF} className={cn(PILL_LINK, "mt-auto h-[60px] flex-none rounded-[18px] bg-ink text-[16px] text-on-ink")}>
        Quero ver o meu
      </Link>
    </div>
  );
}
