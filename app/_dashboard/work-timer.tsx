"use client";

import { useEffect, useRef, useState } from "react";

import { MAX_DAY_MINUTES, formatClock, formatHours, parseHoursInput } from "@/lib/hours";
import { formatCurrencyBRL } from "@/lib/utils";
import * as workTimerService from "@/services/work-timer.service";

import { useTimerTabTitle, useWorkTimer } from "./use-work-timer";

/** O período do dia que o relógio está contando: o primeiro fecha na manhã, o seguinte na tarde. */
export type TimerPeriod = "morning" | "afternoon";

const PERIOD_LABEL: Record<TimerPeriod, string> = { morning: "Manhã", afternoon: "Tarde" };
const TIME_ERROR = "Não entendi a hora. Use 8, 8:30 ou 830.";

/** Hora do dia digitada ("8", "8:30", "830") em minutos desde a meia-noite; `null` se não dá para entender. */
function parseTimeOfDay(text: string): number | null {
  const minutes = parseHoursInput(text);
  return minutes !== null && minutes < MAX_DAY_MINUTES ? minutes : null;
}

interface TimeFieldProps {
  label: string;
  value: string;
  placeholder: string;
  disabled?: boolean;
  onChange: (value: string) => void;
  /** Ao sair do campo ou com Enter. */
  onCommit: () => void;
}

function TimeField({ label, value, placeholder, disabled, onChange, onCommit }: TimeFieldProps) {
  // O rótulo fica dentro do campo (uma linha a menos de altura) e o <label> inteiro é a área de toque.
  return (
    <label className="flex h-10 min-w-0 flex-1 cursor-text items-center gap-2 rounded-[12px] bg-deep px-3 ring-1 ring-inset ring-on-deep-muted/40 transition-shadow focus-within:ring-on-deep has-[:disabled]:opacity-50">
      <span className="flex-none text-[12px] text-on-deep-muted">{label}</span>
      <input
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        disabled={disabled}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onFocus={(event) => event.target.select()}
        onBlur={onCommit}
        onKeyDown={(event) => {
          // Dentro do formulário do dia, Enter salvaria as horas: aqui só confirma a hora.
          if (event.key !== "Enter") return;
          event.preventDefault();
          onCommit();
        }}
        // 16px: menor que isso faz o iOS dar zoom.
        className="money w-full min-w-0 bg-transparent text-[16px] font-semibold text-on-deep outline-none placeholder:text-on-deep-muted disabled:pointer-events-none"
      />
    </label>
  );
}

interface WorkTimerProps {
  /** "YYYY-MM-DD" de hoje: o cronômetro é só do dia de hoje. */
  today: string;
  /** O período que está sendo contado: o primeiro é a manhã, depois a tarde. */
  period: TimerPeriod;
  /** Os minutos que o relógio já traz: à tarde, os da manhã. O relógio e o dinheiro continuam deles. */
  carriedMinutes: number;
  /** A meta, em minutos (4h de manhã, o dia inteiro à tarde): a barra enche até ela, mas o relógio segue. */
  goalMinutes: number;
  /** O valor da hora: com ele o relógio mostra quanto o tempo contado já rendeu. */
  hourlyRate: number;
  /** O dia já está completo (manhã e tarde preenchidas, ou lançado): o cronômetro zera. */
  dayComplete: boolean;
  /** Põe as horas do período no campo dele. Devolve `false` se a pessoa desistiu (nada mudou). */
  onStop: (minutes: number) => Promise<boolean>;
}

/**
 * O cronômetro de "Lançar hoje": a pessoa diz a hora em que começou e o relógio conta (a barra marca a meta do período, mas o relógio não para nela); ao dizer
 * a hora em que parou, as horas vão para o campo da manhã (ou da tarde) e o relógio zera para o período seguinte. Não
 * grava nada sozinho: quem salva é o "Salvar horas".
 */
export function WorkTimer({ today, period, carriedMinutes, goalMinutes, hourlyRate, dayComplete, onStop }: WorkTimerProps) {
  const { startMinute, elapsedMs, setStart } = useWorkTimer(today);
  // Zera quando o dia passa a estar completo (as duas horas preenchidas ou o dia já lançado). Só na mudança: depois
  // disso a pessoa ainda pode digitar uma hora de início, por exemplo para trocar a tarde.
  const startRef = useRef(startMinute);
  useEffect(() => {
    startRef.current = startMinute;
  });
  useEffect(() => {
    if (dayComplete && startRef.current !== null) setStart(null);
  }, [dayComplete, setStart]);
  // Rascunhos: o texto digitado até a hora ser confirmada. Sem rascunho, o campo mostra o que está guardado.
  const [startDraft, setStartDraft] = useState<string | null>(null);
  const [stopDraft, setStopDraft] = useState("");
  const [error, setError] = useState<string | undefined>();
  // Com o dia completo e o relógio parado, ele fica zerado.
  const carried = dayComplete && startMinute === null ? 0 : carriedMinutes;
  const totalMs = workTimerService.getDayElapsedMs(carried, elapsedMs);
  const progress = workTimerService.getGoalProgress(totalMs, goalMinutes);
  const earned = workTimerService.getElapsedValue(totalMs, hourlyRate);
  const periodLabel = PERIOD_LABEL[period];
  const startText = startDraft ?? (startMinute === null ? "" : formatHours(startMinute));
  useTimerTabTitle(startMinute !== null, formatClock(totalMs), periodLabel);

  function commitStart() {
    if (startDraft === null) return;
    if (startDraft.trim() === "") {
      setStart(null);
      setStartDraft(null);
      setError(undefined);
      return;
    }
    const minute = parseTimeOfDay(startDraft);
    if (minute === null) {
      setError(TIME_ERROR);
      return;
    }
    setStart(minute);
    setStartDraft(null);
    setError(undefined);
  }

  async function commitStop() {
    if (stopDraft.trim() === "") return;
    const stopMinute = parseTimeOfDay(stopDraft);
    if (stopMinute === null) {
      setError(TIME_ERROR);
      return;
    }
    if (startMinute === null) {
      setError("Diga antes a hora em que começou.");
      return;
    }
    const minutes = workTimerService.getWorkedMinutes(startMinute, stopMinute);
    if (minutes === null) {
      setError("A hora em que parou tem que ser depois da hora em que começou.");
      return;
    }
    setError(undefined);
    if (await onStop(minutes)) {
      setStopDraft("");
      setStart(null);
    }
  }

  return (
    <div className="flex flex-col gap-2 rounded-[18px] bg-deep-empty p-2.5">
      <div className="flex items-center justify-between gap-3">
        {/* `role="timer"` não anuncia a cada segundo; o texto ao lado é o que se lê em voz alta. */}
        <span
          role="timer"
          aria-label={`Tempo da ${periodLabel.toLowerCase()}`}
          className="display money text-[26px] leading-none tracking-[-0.03em] tabular-nums"
        >
          {formatClock(totalMs)}
        </span>
        <div className="flex min-w-0 flex-col items-end gap-1">
          {/* Sem `aria-live`: mudaria a cada poucos segundos. O total do dia é lido em "Lançar horas". */}
          <span
            aria-label={`Ganho da ${periodLabel.toLowerCase()}: ${formatCurrencyBRL(earned)}`}
            className="money text-[16px] font-semibold leading-none tabular-nums text-lime"
          >
            {formatCurrencyBRL(earned)}
          </span>
        </div>
      </div>

      <div
        role="progressbar"
        aria-label={`Meta da ${periodLabel.toLowerCase()}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress.ratio * 100)}
        className="h-1.5 overflow-hidden rounded-full bg-deep-line"
      >
        <div className="motion-size h-full rounded-full bg-lime" style={{ width: `${progress.ratio * 100}%` }} />
      </div>

      <div className="flex gap-2.5">
        <TimeField
          label="Comecei"
          placeholder="8h"
          value={startText}
          onChange={setStartDraft}
          onCommit={commitStart}
        />
        <TimeField
          label="Parei"
          placeholder="12h"
          disabled={startMinute === null}
          value={stopDraft}
          onChange={setStopDraft}
          onCommit={commitStop}
        />
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
