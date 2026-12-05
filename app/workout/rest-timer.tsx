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
        "glass fixed inset-x-3 bottom-[88px] z-40 overflow-hidden rounded-[24px] p-4 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[320px]",
        isDone && "ring-2 ring-lime"
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <div className="min-w-0">
          <p role="status" className="eyebrow flex items-center gap-1.5">
            <Timer className="h-3.5 w-3.5" aria-hidden /> {isDone ? "Pode ir" : "Descanso"}
          </p>
          <p aria-hidden className="display mt-1 text-[40px] leading-none text-ink">
            {formatClock(left)}
          </p>
        </div>
        <Button variant={isDone ? "primary" : "outline"} size="sm" onClick={onStop}>
          {isDone ? "Fechar" : "Parar"}
        </Button>
      </div>
      <span
        aria-hidden
        className="absolute inset-x-0 bottom-0 h-1 origin-left bg-lime transition-[width] duration-300 ease-linear"
        style={{ width: `${(left / seconds) * 100}%` }}
      />
    </div>
  );
}

export { RestTimer };
