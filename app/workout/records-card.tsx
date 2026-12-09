"use client";

import { memo, useMemo } from "react";
import { ArrowUp, Trophy } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import { getRecentRecords } from "@/services/workout-strength.service";
import type { Workout } from "@/types/workout";

import { formatDelta, formatKg } from "./format";

/** Os recordes dos últimos 28 dias, e quantos cabem na lista. */
const RECORD_DAYS = 28;
const RECORDS_SHOWN = 8;

interface RecordsCardProps {
  logs: Workout["logs"];
  today: string;
  className?: string;
}

/** Os treinos em que a força estimada de um exercício passou a de todos os anteriores: o que mais motiva ver. */
function RecordsCardView({ logs, today, className }: RecordsCardProps) {
  const records = useMemo(() => getRecentRecords(logs, today, RECORD_DAYS).slice(0, RECORDS_SHOWN), [logs, today]);

  return (
    <Card id="recordes" className={cn("flex flex-col", className)}>
      <CardHeader variant="panel" icon={Trophy} title="Recordes" aside={`últimos ${RECORD_DAYS} dias`} />

      {records.length > 0 ? (
        <ul className="divide-y divide-line">
          {records.map((record) => (
            <li key={record.id} className="flex items-center gap-4 py-3 first:pt-0">
              <span className="min-w-0 flex-1">
                <span className="block break-words text-[14px] font-medium leading-tight text-ink">{record.name}</span>
                <span className="money block text-[13px] text-muted">
                  {formatKg(record.kg)} × {record.reps} · {dayMonthLabel(record.date)}
                </span>
              </span>
              <span className="money flex flex-none items-center gap-1 rounded-full bg-lime-soft px-3 py-1 text-[13px] font-semibold text-ink ring-1 ring-inset ring-lime-line">
                <ArrowUp className="h-3.5 w-3.5" aria-hidden />
                {formatDelta(record.gain)} kg
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Ainda sem recorde nos últimos {RECORD_DAYS} dias. Quando uma carga ou uma repetição passar o seu melhor num
            exercício, ele aparece aqui.
          </p>
        </div>
      )}

      <p className="mt-auto pt-5 text-[12px] text-faint">
        Compara a força estimada (1RM, fórmula de Epley: carga × (1 + repetições ÷ 30)), então mais repetições com a mesma
        carga também contam. O ganho é sobre o melhor treino anterior.
      </p>
    </Card>
  );
}

export const RecordsCard = memo(RecordsCardView);
