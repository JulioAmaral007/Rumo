"use client";

import { useState } from "react";
import { CircleCheck } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Occurrence } from "@/types/expense";

const CONFETTI_COLORS = ["var(--lime)", "var(--accent)", "var(--parcel)", "var(--ink)"];
const PARTICLES = Array.from({ length: 28 }, (_, index) => {
  // Pseudoaleatório determinístico: o mesmo desenho a cada render.
  const angle = (index / 28) * Math.PI * 2 + Math.sin(index * 12.9898) * 0.4;
  const distance = 60 + ((index * 37) % 50);
  return {
    dx: `${Math.cos(angle) * distance}px`,
    dy: `${Math.sin(angle) * distance + 30}px`,
    rot: `${(index * 97) % 360}deg`,
    color: CONFETTI_COLORS[index % CONFETTI_COLORS.length],
    wide: index % 3 === 0,
  };
});

interface PaymentTrailProps {
  occurrences: Occurrence[];
  paidTotal: number;
  remainingTotal: number;
}

/**
 * Um bloco por conta do mês, mais largo quanto maior o valor (com um piso, para a pequena não virar um ponto ao
 * lado de uma grande); fica verde-limão quando é paga (as pagas vêm
 * primeiro, então a trilha enche da esquerda para a direita). Ao quitar tudo durante o uso, solta confete.
 */
export function PaymentTrail({ occurrences, paidTotal, remainingTotal }: PaymentTrailProps) {
  const paidCount = occurrences.filter((occurrence) => occurrence.paid).length;
  const complete = paidCount === occurrences.length;
  const blocks = [...occurrences].sort((a, b) => Number(b.paid) - Number(a.paid));

  // Só comemora a transição feita agora, não ao abrir um mês já quitado.
  const [prevComplete, setPrevComplete] = useState(complete);
  const [celebrating, setCelebrating] = useState(false);
  if (complete !== prevComplete) {
    setPrevComplete(complete);
    setCelebrating(complete);
  }

  return (
    <div className="relative">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 text-[13px] text-muted">
        <p className="flex items-center gap-1.5">
          {complete && <CircleCheck className="h-4 w-4 animate-pop self-center text-good" />}
          {complete ? "Mês quitado" : `${paidCount} de ${occurrences.length} contas pagas`}
        </p>
        <p>
          {complete ? "Pago" : "A pagar"}{" "}
          <span className="money text-[15px] font-semibold text-ink">
            {formatCurrencyBRL(complete ? paidTotal : remainingTotal)}
          </span>
        </p>
      </div>
      <div className="mt-3 flex h-3 gap-[3px]" aria-hidden>
        {blocks.map((occurrence) => (
          <span
            key={occurrence.expense.id}
            title={`${occurrence.expense.name}: ${occurrence.paid ? "pago" : "a pagar"}`}
            className={cn(
              "min-w-1 rounded-[5px] transition-colors duration-500",
              occurrence.paid ? "bg-lime ring-1 ring-inset ring-lime-line" : "bg-raised"
            )}
            // Cada bloco parte de 16px (encolhe se não couberem) e o resto da trilha é repartido pelo valor.
            style={{ flex: `${occurrence.amount} 1 16px` }}
          />
        ))}
      </div>

      {celebrating && (
        <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden>
          {PARTICLES.map((particle, index) => (
            <span
              key={index}
              onAnimationEnd={index === 0 ? () => setCelebrating(false) : undefined}
              className={cn("absolute block rounded-[2px]", particle.wide ? "h-1.5 w-3" : "h-2 w-2")}
              style={
                {
                  background: particle.color,
                  "--dx": particle.dx,
                  "--dy": particle.dy,
                  "--rot": particle.rot,
                  animation: "confetti-fall 1.1s cubic-bezier(0.2, 0.7, 0.3, 1) forwards",
                } as React.CSSProperties
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}
