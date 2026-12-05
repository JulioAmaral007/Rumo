"use client";

import { memo, useRef, useState } from "react";
import { Copy, History, Upload } from "lucide-react";
import { toast } from "sonner";

import { importLegacyWorkoutAction } from "@/actions/workout.actions";
import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { dayMonthLabel } from "@/lib/month";
import { cn } from "@/lib/utils";
import * as workoutService from "@/services/workout.service";
import type { Workout } from "@/types/workout";

const DAYS_SHOWN = 8;

function HistoryCardView({ workout, className }: { workout: Workout; className?: string }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const days = workoutService.getHistory(workout, DAYS_SHOWN);

  async function copy() {
    try {
      await navigator.clipboard.writeText(workoutService.historyAsText(workout));
      toast.success("Registro copiado.");
    } catch {
      toast.error("Não foi possível copiar. O navegador não deixou.");
    }
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsImporting(true);
    try {
      const result = await importLegacyWorkoutAction(await file.text());
      if (result.error) toast.error(result.error);
      else toast.success(`Importado: ${result.logs} registros em ${result.days} dias.`);
    } catch {
      toast.error("Não foi possível ler o arquivo.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <Card id="registro" className={cn("flex flex-col", className)}>
      <CardHeader icon={History} title="Registro" aside={`últimos ${DAYS_SHOWN} dias de treino`} />

      {days.length > 0 ? (
        <ul className="space-y-4">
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

      <div className="mt-auto flex flex-wrap gap-2.5 pt-5">
        <Button variant="outline" size="sm" onClick={() => void copy()} disabled={days.length === 0}>
          <Copy className="h-4 w-4" /> Copiar registro
        </Button>
        <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()} disabled={isImporting}>
          <Upload className="h-4 w-4" /> Importar do app Treino
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleFile} />
      </div>
      <p className="mt-3 text-[12px] text-faint">
        O registro fica na sua conta e entra no backup do Rumo. “Importar” junta o arquivo{" "}
        <code className="text-[11.5px]">treino-backup-….json</code> do app Treino ao que já está aqui.
      </p>
    </Card>
  );
}

export const HistoryCard = memo(HistoryCardView);
