import { CalendarCheck, CircleCheck, History, ListChecks, Scale } from "lucide-react";

import { Card } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";

import { Stat } from "../_dashboard/stats-strip";
import { formatKg } from "./format";

interface WorkoutStatsProps {
  today: string;
  sets: number;
  logged: number;
  exercises: number;
  /** Dias com treino registrado na semana de hoje. */
  weekDays: number;
  lastDate: string | null;
  weight: number | null;
  className?: string;
}

/** Os números da sessão e da semana, numa faixa só, como a do painel. */
export function WorkoutStats({ today, sets, logged, exercises, weekDays, lastDate, weight, className }: WorkoutStatsProps) {
  return (
    <Card aria-label="Números do treino" className={cn("py-5 sm:px-8", className)}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <Stat icon={ListChecks} label="Séries válidas">
          {sets}
        </Stat>
        <Stat icon={CircleCheck} label="Registrados hoje">
          {logged}
          <span className="ml-1.5 text-[0.5em] font-medium tracking-normal text-faint">de {exercises}</span>
        </Stat>
        <Stat icon={CalendarCheck} label="Treinos na semana">
          {weekDays}
          <span className="ml-1.5 text-[0.5em] font-medium tracking-normal text-faint">de 5</span>
        </Stat>
        <Stat icon={History} label="Último treino">
          {lastDate === null ? "—" : lastDate === today ? "Hoje" : dayMonthLabel(lastDate)}
        </Stat>
        <Stat icon={Scale} label="Peso">
          {weight === null ? "—" : formatKg(weight)}
        </Stat>
      </dl>
    </Card>
  );
}
