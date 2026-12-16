"use client";

import { useRef, useState } from "react";
import { Copy, Upload } from "lucide-react";
import { toast } from "sonner";

import { importSuggestionsAction } from "@/actions/suggestion.actions";
import { importLegacyWorkoutAction } from "@/actions/workout.actions";
import { Button } from "@/components/ui/button";
import { monthLabel } from "@/lib/month";
import * as workoutService from "@/services/workout.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Portfolio } from "@/types/investment";
import type { Workout } from "@/types/workout";

import { BackupBlock } from "./backup-block";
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
  const workoutFileRef = useRef<HTMLInputElement>(null);
  const suggestionsFileRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);
  const hasWorkout = workoutService.getHistory(workout, 1).length > 0;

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
      <BackupBlock />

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
