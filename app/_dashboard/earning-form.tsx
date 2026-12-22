"use client";

import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { toast } from "sonner";

import {
  removeDailyEarningAction,
  restoreDailyEarningAction,
  setDailyHoursAction,
} from "@/actions/income.actions";
import { Button } from "@/components/ui/button";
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
      <label htmlFor={id} className="mb-1 block text-[12px] text-on-deep-muted">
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
        wrapperClassName="h-10 rounded-[12px] bg-deep-empty ring-on-deep-muted/40 focus-within:ring-on-deep"
        className="money font-semibold text-on-deep placeholder:text-on-deep-muted"
      />
    </div>
  );
}

/** Um período sem horas fica em branco no campo. */
function fieldValue(minutes: number | undefined): string {
  return minutes ? formatHours(minutes) : "";
}

/** O que o dia diz sobre si, no selo ao lado da data. */
function dayStatus(day: EarningDay): string {
  if (day.amount === null) return day.holiday ? "feriado" : "sem lançamento";
  if (day.amount === 0) return "não trabalhou";
  return day.hours ? `lançado · ${formatHours(day.hours.morning + day.hours.afternoon)}` : "lançado";
}

interface EarningFormProps {
  day: EarningDay;
  today: string;
  earnings: CycleEarnings;
  hourlyRate: number;
  hoursPerDay: number;
}

/**
 * O lançamento do dia escolhido (hoje, a menos que se escolha outro no calendário): as horas da manhã e da tarde, e o
 * valor é calculado. Fica sobre o fundo escuro do cartão "Lançar hoje".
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
  const normalTotal = formatHours(normalDay.morning + normalDay.afternoon);
  // O cronômetro conta um período por vez: a manhã até ela ter horas, depois a tarde, que continua do tempo da manhã.
  // A meta é a metade da jornada combinada de manhã (4h numa de 8h) e a jornada inteira à tarde.
  const morningFilled = (morningMinutes ?? 0) > 0;
  const afternoonFilled = (afternoonMinutes ?? 0) > 0;
  const timerPeriod = morningFilled ? "afternoon" : "morning";
  const timerCarried = timerPeriod === "afternoon" ? (morningMinutes ?? 0) : 0;
  const timerGoal = timerPeriod === "morning" ? normalDay.morning : normalDay.morning + normalDay.afternoon;
  // Já é um dia normal: não há o que trocar.
  const isNormalDay = day.hours?.morning === normalDay.morning && day.hours?.afternoon === normalDay.afternoon;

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

  /** Num dia já lançado, pergunta antes: um toque sem querer apagaria o que foi digitado. */
  async function saveNormalDay() {
    if (day.amount !== null && day.amount > 0) {
      const current = day.hours
        ? formatHours(day.hours.morning + day.hours.afternoon)
        : formatCurrencyBRL(day.amount);
      const confirmed = await confirmAction({
        title: `Trocar o lançamento de ${dayMonthLabel(date)}?`,
        description: `O dia está com ${current} e passa a ter ${normalTotal}.`,
        confirmLabel: "Trocar",
      });
      if (!confirmed) return;
    }
    await save(normalDay);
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
          <span className="money text-[15px] font-semibold text-on-deep">
            {formatCurrencyBRL(incomeService.getHoursValue(typed, hourlyRate))}
          </span>
        </>
      );
    }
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

  return (
    <form
      id={FORM_ID}
      onSubmit={handleSubmit}
      noValidate
      // `justify-between`: ao lado do resumo o cartão acompanha a altura dele; a sobra se reparte entre os blocos (o
      // `gap` é o mínimo) em vez de virar um vazio, e os botões ficam no pé.
      className="flex flex-1 scroll-mb-24 flex-col justify-between gap-3 sm:scroll-mb-4"
    >
      <div className="flex flex-col gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="display text-[20px] leading-none tracking-[-0.03em] sm:text-[22px]">{dayLabel(date)}</span>
          <span className="rounded-full bg-deep-empty px-2.5 py-1 text-[12px] font-semibold text-on-deep">
            {dayStatus(day)}
          </span>
        </div>
        <p aria-live="polite" className="text-[13px] text-on-deep-muted">
          {describeDay()}
        </p>
      </div>

      {/* Acima dos campos: continua à vista com o teclado do celular aberto. Hoje é o cronômetro; nos outros dias
          (já passados) não há o que contar, então fica o "Dia normal". */}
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
      ) : (
        <Button
          type="button"
          size="lg"
          onClick={saveNormalDay}
          disabled={isNormalDay}
          className="h-[52px] flex-none rounded-[14px] text-[16px] font-semibold"
        >
          <Check className="h-[18px] w-[18px]" strokeWidth={2.4} aria-hidden />
          Dia normal ({normalTotal})
        </Button>
      )}

      <p className="flex items-center gap-2.5 text-[11px] text-on-deep-muted" aria-hidden>
        <span className="h-px flex-1 bg-deep-line" />
        ou informe as horas
        <span className="h-px flex-1 bg-deep-line" />
      </p>

      <div className="flex gap-3">
        <HoursField id={MORNING_ID} label="Manhã" value={morning} onChange={setMorning} />
        <HoursField id={AFTERNOON_ID} label="Tarde" value={afternoon} onChange={setAfternoon} />
      </div>

      {error && (
        <p role="alert" className="-mt-2 text-[13px] text-bad">
          {error}
        </p>
      )}

      {/* Ao lado do resumo (notebook) o cartão acompanha a altura dele: os botões descem para o pé. */}
      <div className="flex flex-wrap gap-x-2.5 gap-y-0 lg:mt-auto">
        <Button
          type="submit"
          variant="ghost"
          className="h-10 flex-1 text-[14px] font-semibold text-on-deep ring-1 ring-inset ring-on-deep/40 hover:bg-deep-empty hover:text-on-deep"
        >
          Salvar horas
        </Button>
        {day.amount !== 0 && planned > 0 && (
          <Button
            type="button"
            variant="ghost"
            onClick={() => save({ morning: 0, afternoon: 0 })}
            className="h-10 flex-1 text-[14px] text-on-deep-muted underline hover:bg-transparent hover:text-on-deep"
          >
            Não trabalhei
          </Button>
        )}
        {day.amount !== null && (
          <Button
            type="button"
            variant="ghost"
            onClick={handleRemove}
            className="h-10 flex-1 text-[14px] text-on-deep-muted underline hover:bg-transparent hover:text-on-deep"
          >
            Apagar
          </Button>
        )}
      </div>
    </form>
  );
}
