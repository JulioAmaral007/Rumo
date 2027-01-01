import type { Ref } from "react";

import { cn } from "@/lib/utils";

import type { AuthRoute } from "./auth-route";

interface AuthPromoProps {
  ref: Ref<HTMLElement>;
  route: AuthRoute;
  /** `null` até o navegador dizer que mês é. */
  map: { month: string; place: string } | null;
  className?: string;
}

/** A faixa ao pé do mapa: para que serve o app e que paisagem é a deste mês. */
export function AuthPromo({ ref, route, map, className }: AuthPromoProps) {
  const { before, highlight, after } = route.headline;

  return (
    <section
      ref={ref}
      aria-label="O que o Rumo faz"
      className={cn(
        "flex flex-col items-start gap-[18px] rounded-[24px] bg-surface px-5 py-4 text-left sm:px-7 sm:py-5",
        "min-[1100px]:min-h-[7.375rem] min-[1100px]:flex-row min-[1100px]:items-center min-[1100px]:justify-between min-[1100px]:gap-7 min-[1100px]:shadow-float",
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-1.5">
        <h2 className="display text-balance text-[24px] font-bold leading-[1.15] text-ink min-[1100px]:text-[26px]">
          {before} <span className="text-good">{highlight}</span> {after}
        </h2>
        <p className="text-pretty text-[14px] text-muted">{route.description}</p>
      </div>

      <div
        className={cn(
          "flex w-full flex-none flex-col whitespace-nowrap border-t border-line pt-4 text-[14px] leading-[1.35] text-muted",
          "min-[1100px]:w-auto min-[1100px]:border-l min-[1100px]:border-t-0 min-[1100px]:pl-7 min-[1100px]:pt-0",
          // A altura fica reservada antes de o mês chegar, para o card não pular.
          "min-h-[3lh]"
        )}
      >
        {map && (
          <>
            <strong className="text-[22px] tracking-[-0.03em] text-ink">{map.month}</strong>
            <span>{map.place}</span>
            <span>O mapa muda todo mês</span>
          </>
        )}
      </div>
    </section>
  );
}
