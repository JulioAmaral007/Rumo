import { ArrowRight, ArrowUp, Info } from "lucide-react";

import { formatDecimal } from "@/lib/decimal";
import { cn } from "@/lib/utils";
import { STALL_SESSIONS } from "@/services/workout-strength.service";
import type { ProgressAdvice } from "@/types/workout";

import { formatKg } from "./format";

const BOX = "mt-2.5 flex items-start gap-2 rounded-[14px] px-3.5 py-2.5 text-[13px] text-ink @3xl:col-span-full";

/**
 * O que fazer no próximo treino do exercício. Subir é o único aviso em destaque (verde-limão); manter é o normal e
 * a estagnação é um lembrete de checar o resto antes de mexer no treino. O ícone e o texto dizem qual é qual.
 */
export function AdviceNote({ advice }: { advice: ProgressAdvice }) {
  const next = advice.isToday ? " na próxima sessão" : "";

  if (advice.kind === "raise") {
    const range =
      advice.from === advice.to ? formatDecimal(advice.from) : `${formatDecimal(advice.from)}–${formatDecimal(advice.to)}`;
    return (
      <p className={cn(BOX, "bg-lime-soft ring-1 ring-inset ring-lime-line")}>
        <ArrowUp className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
        <span>
          Topo da faixa: {advice.reps} reps com {formatKg(advice.kg)}. Se foi em todas as séries, no RIR certo, suba para{" "}
          <strong className="money font-semibold">{range} kg</strong>
          {next}.
        </span>
      </p>
    );
  }

  if (advice.kind === "stalled") {
    return (
      <p className={cn(BOX, "bg-sunken")}>
        <Info className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
        <span>
          Sem passar do melhor há {advice.sessions} treinos (o guia pede cuidado a partir de {STALL_SESSIONS}). Antes de
          mexer no treino, confira sono, comida e se as séries estão chegando ao RIR pedido.
        </span>
      </p>
    );
  }

  return (
    <p className={cn(BOX, "bg-sunken")}>
      <ArrowRight className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
      <span>
        Mantenha <strong className="money font-semibold">{formatKg(advice.kg)}</strong> e tente{" "}
        <strong className="money font-semibold">{advice.target} reps</strong> em pelo menos uma série
        {next} (última: {advice.reps}).
      </span>
    </p>
  );
}
