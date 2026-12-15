"use client";

import { useRef, useState } from "react";
import { Copy, Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { exportBackupAction, importBackupAction } from "@/actions/backup.actions";
import { importSuggestionsAction } from "@/actions/suggestion.actions";
import { importLegacyWorkoutAction } from "@/actions/workout.actions";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { downloadFile } from "@/lib/download";
import { monthLabel, todayDateValue } from "@/lib/month";
import * as workoutService from "@/services/workout.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Portfolio } from "@/types/investment";
import type { Workout } from "@/types/workout";

import { InvestmentsExport } from "./investments-export";
import { SettingsBlock } from "./settings-section";

interface DataSectionProps {
  assets: Asset[];
  expenses: Expense[];
  income: Income;
  portfolio: Portfolio;
  workout: Workout;
}

/**
 * Os dados ficam na conta; aqui estão as cópias que são suas (backup em arquivo, investimentos em planilha, registro de
 * treino em texto) e as entradas de fora (backup do Rumo, arquivo do app Treino antigo).
 */
export function DataSection({ assets, expenses, income, portfolio, workout }: DataSectionProps) {
  const backupFileRef = useRef<HTMLInputElement>(null);
  const workoutFileRef = useRef<HTMLInputElement>(null);
  const suggestionsFileRef = useRef<HTMLInputElement>(null);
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

  async function handleSuggestionsChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsImporting(true);
    try {
      const result = await importSuggestionsAction(await file.text());
      if (result.error) toast.error(result.error);
      else toast.success(`Pesquisa de ${monthLabel(result.month ?? "")} importada: ${result.count} sugestões.`);
    } catch {
      toast.error("Não foi possível ler o arquivo.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-3 @2xl:grid-cols-2">
      <SettingsBlock title="Backup" description="Baixe uma cópia de vez em quando. Importar substitui tudo o que está na conta.">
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
      </SettingsBlock>

      <InvestmentsExport assets={assets} portfolio={portfolio} expenses={expenses} income={income} />

      <SettingsBlock
        title="Sugestões de compra"
        description="Importe o arquivo da pesquisa do mês (rumo-sugestoes-AAAA-MM.json). Importar de novo o mesmo mês troca a pesquisa dele."
      >
        <Button variant="outline" onClick={() => suggestionsFileRef.current?.click()} disabled={isImporting}>
          <Upload className="h-4 w-4" /> Importar pesquisa do mês
        </Button>
        <input
          ref={suggestionsFileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleSuggestionsChosen}
        />
      </SettingsBlock>

      <SettingsBlock
        title="Treino"
        description="O registro entra no backup do Rumo. “Importar do app Treino” junta o arquivo treino-backup-….json ao que já está aqui."
      >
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
      </SettingsBlock>
    </div>
  );
}
