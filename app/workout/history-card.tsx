"use client";

import { memo } from "react";
import { History } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as workoutService from "@/services/workout.service";
import type { Workout } from "@/types/workout";

const DAYS_SHOWN = 8;

function HistoryCardView({ workout, className }: { workout: Workout; className?: string }) {
  const days = workoutService.getHistory(workout, DAYS_SHOWN);

  return (
    <Card id="registro" className={cn("flex flex-col lg:h-[36rem]", className)}>
      <CardHeader variant="panel" icon={History} title="Registro" aside={`últimos ${DAYS_SHOWN} dias de treino`} />

      {days.length > 0 ? (
        <ul className="scroll-pill space-y-4 lg:-mr-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3">
          {days.map(({ date, session, lines }) => (
            <li key={date}>
              <p className="eyebrow text-[11px]">
                {dayMonthLabel(date)} · {session}
              </p>
              <ul className="mt-1.5 divide-y divide-line">
                {lines.map(({ id, name, entry }) => (
                  <li key={id} className="flex items-baseline justify-between gap-4 py-1.5 text-[13px]">
                    <span className="min-w-0 text-muted">{name}</span>
                    <span className="money flex-none font-semibold text-ink">{workoutService.describeEntry(entry)}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <div className="flex flex-1 items-center justify-center rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">Nenhum treino registrado ainda.</p>
        </div>
      )}

      <p className="mt-auto pt-5 text-[12px] text-faint">
        O registro fica na sua conta e entra no backup do Rumo. Para copiá-lo ou importar o arquivo do app Treino, abra
        Configurações, no menu da conta.
      </p>
    </Card>
  );
}

export const HistoryCard = memo(HistoryCardView);
