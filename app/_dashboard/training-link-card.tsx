import Link from "next/link";
import { Dumbbell } from "lucide-react";

import { Card } from "@/components/ui/card";
import { formatHours } from "@/lib/hours";
import { cn } from "@/lib/utils";
import type { TrainingLink } from "@/types/overview";

/** Uma frase sobre treino e trabalho; o gráfico fica na página de treino. */
export function summarizeTraining({ hasWorkout, comparison, weeks, needed }: TrainingLink): string {
  if (!hasWorkout) return "Anote um treino para comparar as semanas.";
  if (comparison) {
    const { more, less, threshold } = comparison;
    const difference = more.averageMinutes - less.averageMinutes;
    if (Math.abs(difference) < 60) return "Treinando mais, você trabalhou praticamente as mesmas horas.";
    return `Com ${threshold} ou mais treinos na semana, ${formatHours(Math.abs(difference))} ${difference > 0 ? "a mais" : "a menos"} de trabalho.`;
  }
  if (weeks.length < needed) return `${weeks.length} de ${needed} semanas completas para comparar.`;
  return "O treino foi parecido em todas as semanas: nada a comparar ainda.";
}

export function TrainingLinkCard({ link, className }: { link: TrainingLink; className?: string }) {
  return (
    <Card className={cn("flex items-center gap-3.5 py-5 sm:px-6 sm:py-5 xl:px-6 xl:py-5", className)}>
      <div className="flex min-w-0 flex-1 flex-col">
        <h2 className="flex items-center gap-2 text-[15px] font-bold text-ink">
          <Dumbbell className="h-[18px] w-[18px] flex-none" strokeWidth={2} aria-hidden />
          Treino e trabalho
        </h2>
        <p className="text-[13px] text-muted">{summarizeTraining(link)}</p>
      </div>
      <Link
        href="/workout"
        className="flex min-h-11 flex-none items-center rounded-full bg-raised px-[18px] text-[14px] font-semibold text-ink transition-colors hover:brightness-95"
      >
        Abrir
      </Link>
    </Card>
  );
}
