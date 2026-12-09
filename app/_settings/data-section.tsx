"use client";

import { useRef, useState } from "react";
import { Copy, Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { exportBackupAction, importBackupAction } from "@/actions/backup.actions";
import { importLegacyWorkoutAction } from "@/actions/workout.actions";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { downloadFile } from "@/lib/download";
import { todayDateValue } from "@/lib/month";
import * as workoutService from "@/services/workout.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Portfolio } from "@/types/investment";
import type { Workout } from "@/types/workout";

import { InvestmentsExport } from "./investments-export";

interface DataSectionProps {
  assets: Asset[];
  expenses: Expense[];
  portfolio: Portfolio;
  workout: Workout;
}

/**
 * Os dados ficam na conta; aqui estão as cópias que são suas (backup em arquivo, investimentos em planilha, registro de
 * treino em texto) e as entradas de fora (backup do Rumo, arquivo do app Treino antigo).
 */
export function DataSection({ assets, expenses, portfolio, workout }: DataSectionProps) {
  const backupFileRef = useRef<HTMLInputElement>(null);
  const workoutFileRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const hasWorkout = workoutService.getHistory(workout, 1).length > 0;

  function handleExport() {
    try {
      const json = exportBackupAction();
      downloadFile(json, `rumo-backup-${todayDateValue()}.json`, "application/json");
      toast.success("Backup baixado.");
    } catch {
      toast.error("Não foi possível gerar o backup. Tente de novo.");
    }
  }

  async function handleBackupChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const confirmed = await confirmAction({
      title: "Importar este backup?",
      description:
        "Isso substitui os ganhos, TODOS os gastos, os valores guardados, os ativos e os treinos (se o arquivo tiver) salvos na sua conta. Não dá para desfazer: baixe um backup antes se quiser guardar o que existe agora.",
      confirmLabel: "Substituir tudo",
      tone: "danger",
    });
    if (!confirmed) return;

    setIsImporting(true);
    try {
      const result = await importBackupAction(await file.text());
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Backup importado.");
    } catch {
      toast.error("Não foi possível ler o arquivo. Confira se é um backup do Rumo.");
    } finally {
      setIsImporting(false);
    }
  }

  async function handleCopyWorkout() {
    try {
      await navigator.clipboard.writeText(workoutService.historyAsText(workout));
      toast.success("Registro de treino copiado.");
    } catch {
      toast.error("Não foi possível copiar. O navegador não deixou.");
    }
  }

  async function handleWorkoutChosen(event: React.ChangeEvent<HTMLInputElement>) {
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <p className="text-[14px] text-muted">
          Seus dados ficam salvos na sua conta. Baixe um backup de vez em quando.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={handleExport}>
            <Download className="h-4 w-4" /> Baixar backup
          </Button>
          <Button variant="outline" onClick={() => backupFileRef.current?.click()} disabled={isImporting}>
            <Upload className="h-4 w-4" /> Importar backup
          </Button>
          <input
            ref={backupFileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleBackupChosen}
          />
        </div>
      </div>

      <InvestmentsExport assets={assets} portfolio={portfolio} expenses={expenses} />

      <div className="flex flex-col gap-3">
        <p className="text-[14px] text-muted">
          Treino: o registro entra no backup do Rumo. “Importar do app Treino” junta o arquivo{" "}
          <code className="text-[12.5px]">treino-backup-….json</code> ao que já está aqui.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => void handleCopyWorkout()} disabled={!hasWorkout}>
            <Copy className="h-4 w-4" /> Copiar registro
          </Button>
          <Button variant="outline" onClick={() => workoutFileRef.current?.click()} disabled={isImporting}>
            <Upload className="h-4 w-4" /> Importar do app Treino
          </Button>
          <input
            ref={workoutFileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={handleWorkoutChosen}
          />
        </div>
      </div>
    </div>
  );
}
