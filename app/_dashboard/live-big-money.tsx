"use client";

import { BigMoney } from "@/components/ui/big-money";
import * as workTimerService from "@/services/work-timer.service";

import { useWorkTimer } from "./use-work-timer";

interface LiveBigMoneyProps {
  /** "YYYY-MM-DD" de hoje: o cronômetro é só do dia de hoje. */
  today: string;
  hourlyRate: number;
  /** O que já está lançado no ciclo. */
  value: number;
}

/**
 * O número grande do mês subindo junto com o cronômetro de "Lançar hoje": soma ao lançado o que o tempo contado já
 * rende. Só entra no ciclo que contém hoje. Componente à parte para que só ele redesenhe a cada segundo; não grava nada.
 */
export function LiveBigMoney({ today, hourlyRate, value }: LiveBigMoneyProps) {
  const { elapsedMs } = useWorkTimer(today);
  const live = workTimerService.getElapsedValue(elapsedMs, hourlyRate);
  // Contando, o valor muda todo segundo: sem a animação de contagem, que reiniciaria a cada passo.
  return <BigMoney value={value + live} instant={live > 0} />;
}
