"use client";

import { useEffect, useState } from "react";

/** Um descanso em andamento. O `id` muda a cada série anotada. */
export interface Rest {
  id: number;
  endsAt: number;
  seconds: number;
}

const nowMs = () => Date.now();

export function startRest(seconds: number, previous: Rest | null): Rest {
  return { id: (previous?.id ?? 0) + 1, endsAt: nowMs() + seconds * 1000, seconds };
}

function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

interface RestCountdownProps {
  rest: Rest;
  onStop: () => void;
}

/**
 * O descanso entre séries, dentro do bloco de anotar. Conta pelo relógio e não pelos ticks: com a tela apagada o
 * navegador atrasa os intervalos, e o tempo não pode atrasar junto. Quem usa põe o `id` como `key`.
 */
export function RestCountdown({ rest, onStop }: RestCountdownProps) {
  const [left, setLeft] = useState(rest.seconds);
  const isDone = left === 0;

  useEffect(() => {
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((rest.endsAt - nowMs()) / 1000));
      setLeft(remaining);
      if (remaining === 0) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [rest.endsAt]);

  // Um toque no celular avisa que acabou, sem precisar olhar para a tela.
  useEffect(() => {
    if (isDone) navigator.vibrate?.([200, 100, 200]);
  }, [isDone]);

  return (
    <div className="flex items-center gap-3.5">
      <p role="timer" className="display min-w-[66px] text-[25px] leading-none tracking-[-0.03em]">
        {formatClock(left)}
      </p>
      <div aria-hidden className="h-3 flex-1 overflow-hidden rounded-full bg-ink/20">
        <div
          className="h-full bg-ink transition-[width] duration-300 ease-linear"
          style={{ width: `${(left / rest.seconds) * 100}%` }}
        />
      </div>
      <p role="status" className="sr-only">
        {isDone ? "Descanso terminado" : "Descansando"}
      </p>
      <button
        type="button"
        onClick={onStop}
        className="min-h-11 cursor-pointer text-[14px] font-semibold underline underline-offset-[3px]"
      >
        {isDone ? "Pode ir" : "Pular"}
      </button>
    </div>
  );
}
