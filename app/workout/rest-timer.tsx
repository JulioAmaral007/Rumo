"use client";

import { useEffect, useState } from "react";
import { Timer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Quando a pessoa pediu o descanso. O `id` muda a cada pedido, mesmo com os mesmos segundos. */
export interface RestRequest {
  id: number;
  seconds: number;
}

const nowMs = () => Date.now();

const RING_RADIUS = 31;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

interface RestTimerProps {
  seconds: number;
  onStop: () => void;
}

/**
 * Descanso entre séries, numa faixa de vidro por cima da página. Conta pelo relógio e não pelos ticks: com a
 * tela apagada o navegador atrasa os intervalos, e o tempo não pode atrasar junto. Quem usa põe uma `key` por
 * pedido, então cada descanso começa de um componente novo.
 */
function RestTimer({ seconds, onStop }: RestTimerProps) {
  const [endsAt] = useState(() => nowMs() + seconds * 1000);
  const [left, setLeft] = useState(seconds);
  const isDone = left === 0;

  useEffect(() => {
    const id = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endsAt - nowMs()) / 1000));
      setLeft(remaining);
      if (remaining === 0) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [endsAt]);

  // Um toque no celular avisa que acabou, sem precisar olhar para a tela.
  useEffect(() => {
    if (isDone) navigator.vibrate?.([200, 100, 200]);
  }, [isDone]);

  return (
    <div
      className={cn(
        "glass fixed inset-x-3 bottom-20 z-40 overflow-hidden rounded-[24px] p-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[320px]",
        isDone && "ring-2 ring-lime"
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          {/* O anel esvazia até o fim do descanso: dá para ler o tempo que falta sem ler o número. */}
          <div className="relative h-[72px] w-[72px] flex-none">
            <svg viewBox="0 0 72 72" aria-hidden className="h-full w-full -rotate-90">
              <circle cx="36" cy="36" r={RING_RADIUS} fill="none" strokeWidth="5" className="stroke-line" />
              <circle
                cx="36"
                cy="36"
                r={RING_RADIUS}
                fill="none"
                strokeWidth="5"
                strokeLinecap="round"
                className="stroke-lime transition-[stroke-dashoffset] duration-300 ease-linear"
                strokeDasharray={RING_LENGTH}
                strokeDashoffset={RING_LENGTH * (1 - left / seconds)}
              />
            </svg>
            <p aria-hidden className="display absolute inset-0 flex items-center justify-center text-[20px] leading-none text-ink">
              {formatClock(left)}
            </p>
          </div>
          <p role="status" className="eyebrow flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" aria-hidden /> {isDone ? "Pode ir" : "Descanso"}
          </p>
        </div>
        <Button variant={isDone ? "primary" : "outline"} size="sm" onClick={onStop}>
          {isDone ? "Fechar" : "Parar"}
        </Button>
      </div>
    </div>
  );
}

export { RestTimer };
