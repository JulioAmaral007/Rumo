import { memo } from "react";

import { formatHours } from "@/lib/hours";
import { cn } from "@/lib/utils";

interface SessionStatsProps {
  /** "Treino de hoje", "Ficha" ou o dia que se está anotando, com o nome do parque. */
  eyebrow: string;
  sheetName: string;
  done: number;
  planned: number;
  minutesLeft: number;
  liftedKg: number;
  /** O que se anota entra em hoje, e não num dia que já passou. */
  isToday: boolean;
  className?: string;
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <p className="text-[19px] leading-[1.15] font-bold tracking-[-0.035em] text-ink @xl:text-[23px]">{value}</p>
      <p className="text-[13px] leading-[1.3] text-muted @xl:text-[14px]">{label}</p>
    </div>
  );
}

/** O andamento do treino, sobre o mapa: a ficha, as séries, o tempo que falta e a carga levantada. */
export const SessionStats = memo(function SessionStats({
  eyebrow,
  sheetName,
  done,
  planned,
  minutesLeft,
  liftedKg,
  isToday,
  className,
}: SessionStatsProps) {
  return (
    <section
      aria-label="Andamento do treino"
      className={cn("@container rounded-[24px] bg-surface px-[18px] py-5 shadow-float sm:px-7", className)}
    >
      <div className="grid grid-cols-3 items-end gap-x-4 gap-y-4 @xl:grid-cols-[1.7fr_.9fr_1fr_1fr] @xl:gap-x-6">
        <div className="col-span-3 flex min-w-0 flex-col gap-1.5 @xl:col-span-1">
          <p className="text-[13px] leading-[1.3] text-muted @xl:text-[14px]">{eyebrow}</p>
          <h2 className="display text-[38px] leading-none tracking-[-0.05em] text-ink @xl:text-[46px]">{sheetName}</h2>
        </div>
        <Figure value={`${done} de ${planned}`} label="séries feitas" />
        <Figure
          value={minutesLeft === 0 ? "pronto" : minutesLeft < 60 ? `${minutesLeft} min` : formatHours(minutesLeft)}
          label={minutesLeft === 0 ? "treino completo" : "até o fim"}
        />
        <Figure
          value={`${Math.round(liftedKg).toLocaleString("pt-BR")} kg`}
          label={isToday ? "levantados hoje" : "levantados no dia"}
        />
      </div>
    </section>
  );
});
