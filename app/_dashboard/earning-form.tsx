"use client";

import { useEffect, useState } from "react";
import { Clock } from "lucide-react";
import { toast } from "sonner";

import {
  removeDailyEarningAction,
  restoreDailyEarningAction,
  setDailyHoursAction,
} from "@/actions/income.actions";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { MAX_DAY_MINUTES, formatHours, parseHoursInput } from "@/lib/hours";
import { dayLabel, dayMonthLabel, monthName } from "@/lib/month";
import { formatCurrencyBRL, round2 } from "@/lib/utils";
import * as incomeService from "@/services/income.service";
import type { CycleEarnings, EarningDay, WorkedHours } from "@/types/income";

import { setDraftHours } from "./draft-hours";
import { WorkTimer } from "./work-timer";

const FORM_ID = "earning-form";
const MORNING_ID = "earning-morning";
const AFTERNOON_ID = "earning-afternoon";
const LINK =
  "min-h-11 cursor-pointer text-[14px] font-medium text-ink underline underline-offset-[3px] hover:opacity-80";

/**
 * Põe o cursor nas horas e rola até o formulário inteiro aparecer. O foco sozinho não basta: o
 * navegador não sabe da barra inferior do celular (a margem de rolagem do formulário dá o espaço dela).
 */
export function focusDayForm() {
  document.getElementById(MORNING_ID)?.focus({ preventScroll: true });
  document.getElementById(FORM_ID)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
}

interface HoursFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
}

function HoursField({ id, label, value, onChange }: HoursFieldProps) {
  /** Ao sair do campo, o texto vira "4h30": dá para conferir como foi entendido. */
  function handleBlur() {
    const minutes = parseHoursInput(value);
    if (value.trim() !== "" && minutes !== null) onChange(formatHours(minutes));
  }

  return (
    <div className="min-w-0 flex-1">
      <label htmlFor={id} className="mb-1 block text-[13px] text-ink">
        {label}
      </label>
      <Input
        id={id}
        inputMode="decimal"
        autoComplete="off"
        placeholder="0h"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={handleBlur}
        wrapperClassName="h-12 rounded-[14px] bg-surface ring-line focus-within:ring-ink"
        className="money font-semibold text-ink placeholder:text-faint"
      />
    </div>
  );
}

/** Um período sem horas fica em branco no campo. */
function fieldValue(minutes: number | undefined): string {
  return minutes ? formatHours(minutes) : "";
}

interface EarningFormProps {
  day: EarningDay;
  today: string;
  earnings: CycleEarnings;
  hourlyRate: number;
  hoursPerDay: number;
}

/**
 * O lançamento do dia escolhido (hoje, a menos que se escolha outro na faixa de dias): as horas da manhã e da tarde, e o
 * valor é calculado. Fica sobre o cartão lima.
 */
export function EarningForm({ day, today, earnings, hourlyRate, hoursPerDay }: EarningFormProps) {
  const [morning, setMorning] = useState(fieldValue(day.hours?.morning));
  const [afternoon, setAfternoon] = useState(fieldValue(day.hours?.afternoon));
  const [error, setError] = useState<string | undefined>();
  const { date, planned } = day;

  const morningMinutes = parseHoursInput(morning);
  const afternoonMinutes = parseHoursInput(afternoon);
  const typed =
    morningMinutes !== null && afternoonMinutes !== null
      ? { morning: morningMinutes, afternoon: afternoonMinutes }
      : null;
  const typedTotal = typed ? typed.morning + typed.afternoon : 0;
  // Horas ainda não salvas aparecem já na casa do dia no calendário (só quando diferem do que está gravado).
  const savedMorning = day.hours?.morning ?? 0;
  const savedAfternoon = day.hours?.afternoon ?? 0;
  const draftMorning = typed?.morning ?? null;
  const draftAfternoon = typed?.afternoon ?? null;
  useEffect(() => {
    const differs = draftMorning !== null && draftAfternoon !== null && (draftMorning !== savedMorning || draftAfternoon !== savedAfternoon);
    setDraftHours(differs ? { date, hours: { morning: draftMorning, afternoon: draftAfternoon } } : null);
  }, [date, draftMorning, draftAfternoon, savedMorning, savedAfternoon]);
  useEffect(() => () => setDraftHours(null), []);
  const normalDay = incomeService.getNormalDayHours(hoursPerDay);
  // O cronômetro conta um período por vez: a manhã até ela ter horas, depois a tarde, que continua do tempo da manhã.
  // A meta é a metade da jornada combinada de manhã (4h numa de 8h) e a jornada inteira à tarde.
  const morningFilled = (morningMinutes ?? 0) > 0;
  const afternoonFilled = (afternoonMinutes ?? 0) > 0;
  const timerPeriod = morningFilled ? "afternoon" : "morning";
  const timerCarried = timerPeriod === "afternoon" ? (morningMinutes ?? 0) : 0;
  const timerGoal = timerPeriod === "morning" ? normalDay.morning : normalDay.morning + normalDay.afternoon;

  /** Grava o dia e conta o que aconteceu com o previsto do mês. */
  async function save(hours: WorkedHours) {
    setError(undefined);
    const result = await setDailyHoursAction({ date, ...hours }, today);
    // Por aviso: o formulário é recriado assim que o dia muda na tela.
    if (result.error) {
      toast.error(result.error);
      return;
    }
    const total = hours.morning + hours.afternoon;
    const amount = incomeService.getHoursValue(hours, hourlyRate);
    const forecast = round2(earnings.forecast - (day.amount ?? planned) + amount);
    const change = round2(forecast - earnings.forecast);
    // Num mês sem salário não havia previsto na tela para comparar.
    const effect =
      earnings.isUnknown || change === 0 ? "" : ` (${change > 0 ? "+" : "−"}${formatCurrencyBRL(Math.abs(change))})`;
    const entry = total === 0 ? "Sem trabalho" : `${formatHours(total)} (${formatCurrencyBRL(amount)})`;
    toast.success(
      `${entry} em ${dayMonthLabel(date)} · previsto de ${monthName(earnings.month)}: ${formatCurrencyBRL(forecast)}${effect}.`
    );
  }

  /**
   * A hora em que parou, no cronômetro: a primeira vez as horas vão para a manhã, a segunda para a tarde. Com as
   * duas já preenchidas, trocaria a tarde: pergunta antes.
   */
  async function applyTimerMinutes(minutes: number): Promise<boolean> {
    if (timerPeriod === "afternoon" && afternoonFilled) {
      const confirmed = await confirmAction({
        title: "Trocar as horas da tarde?",
        description: `A tarde está com ${formatHours(afternoonMinutes ?? 0)} e passa a ter ${formatHours(minutes)}, o tempo do cronômetro.`,
        confirmLabel: "Trocar",
      });
      if (!confirmed) return false;
    }
    if (timerPeriod === "morning") setMorning(fieldValue(minutes));
    else setAfternoon(fieldValue(minutes));
    setError(undefined);
    return true;
  }

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!typed) {
      setError("Não entendi as horas. Use 4, 4:30, 430 ou 4,5.");
      return;
    }
    if (typedTotal === 0) {
      setError("Informe as horas ou use “Não trabalhei”.");
      return;
    }
    save(typed);
  }

  async function handleRemove() {
    const { previous, error: removeError } = await removeDailyEarningAction(date);
    if (previous === undefined) {
      if (removeError) toast.error(removeError);
      return;
    }
    toast(`Lançamento de ${dayMonthLabel(date)} apagado.`, {
      action: {
        label: "Desfazer",
        onClick: async () => {
          const undone = await restoreDailyEarningAction(date, previous);
          if (undone.error) toast.error(undone.error);
        },
      },
    });
  }

  /** A linha sob a data: quanto as horas digitadas rendem ou, sem elas, a situação do dia. */
  function describeDay() {
    // Acima do limite não há valor a prometer: o dia não pode ser salvo.
    if (typedTotal > MAX_DAY_MINUTES) return "Um dia tem no máximo 24 horas.";
    if (typed && typedTotal > 0) {
      return (
        <>
          {formatHours(typedTotal)} ={" "}
          <span className="money font-semibold text-ink">
            {formatCurrencyBRL(incomeService.getHoursValue(typed, hourlyRate))}
          </span>
        </>
      );
    }
    if (day.isTimeOff) return "Folga planejada, fora do previsto. Se trabalhou, é só lançar as horas.";
    if (day.amount === 0) return "Marcado como não trabalhado.";
    if (day.amount !== null && !day.hours) {
      return `Lançado em valor: ${formatCurrencyBRL(day.amount)}. Informe as horas para substituir.`;
    }
    if (day.holiday) return `${day.holiday}: feriado. O que lançar entra como extra.`;
    if (earnings.isUnknown) return "Sem lançamento neste dia.";
    if (planned <= 0) return "Fim de semana: o que lançar entra como extra.";
    const hours = hourlyRate > 0 ? ` · ${formatHours(Math.round((planned / hourlyRate) * 60))}` : "";
    return `Previsto para o dia: ${formatCurrencyBRL(planned)}${hours}`;
  }

  const links = (
    // A área de toque segue com 44px sem empurrar o título (margem negativa).
    <div className="-my-3 flex flex-wrap items-center justify-end gap-x-4">
      {day.amount !== 0 && planned > 0 && (
        <button type="button" onClick={() => save({ morning: 0, afternoon: 0 })} className={LINK}>
          Não trabalhei
        </button>
      )}
      {day.amount !== null && (
        <button type="button" onClick={handleRemove} className={LINK}>
          Apagar
        </button>
      )}
    </div>
  );

  return (
    <form
      id={FORM_ID}
      onSubmit={handleSubmit}
      noValidate
      className="flex scroll-mb-24 flex-col gap-3.5 sm:scroll-mb-4"
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[15px] font-medium text-ink">{dayLabel(date)}</p>
          {links}
        </div>
        <h2 className="flex items-start gap-2.5 text-[24px] leading-[1.05] font-bold tracking-[-0.035em] text-ink sm:text-[28px]">
          <Clock className="mt-[0.08em] h-6 w-6 flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">{date === today ? "Como foi o trabalho hoje?" : "Como foi o trabalho nesse dia?"}</span>
        </h2>
        <p aria-live="polite" className="text-[13px] text-muted">
          {describeDay()}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <div className="flex items-end gap-2.5">
          <HoursField id={MORNING_ID} label="Manhã" value={morning} onChange={setMorning} />
          <HoursField id={AFTERNOON_ID} label="Tarde" value={afternoon} onChange={setAfternoon} />
          <button
            type="submit"
            className="h-12 flex-none cursor-pointer rounded-[14px] border-[1.5px] border-ink px-4 text-[14px] font-bold text-ink transition-colors hover:bg-raised"
          >
            Salvar
          </button>
        </div>
        {error && (
          <p role="alert" className="text-[12.5px] font-semibold text-bad">
            {error}
          </p>
        )}
      </div>

      {/* Só hoje tem o que contar. */}
      {date === today ? (
        <WorkTimer
          today={today}
          period={timerPeriod}
          carriedMinutes={timerCarried}
          goalMinutes={timerGoal}
          hourlyRate={hourlyRate}
          dayComplete={(morningFilled && afternoonFilled) || (day.amount !== null && day.amount > 0 && !day.hours)}
          onStop={applyTimerMinutes}
        />
      ) : null}
    </form>
  );
}
