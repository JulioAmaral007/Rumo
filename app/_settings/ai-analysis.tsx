"use client";

import { useState } from "react";
import { Copy, Download, LoaderCircle, Sparkles, Square } from "lucide-react";
import { toast } from "sonner";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Markdown } from "@/components/ui/markdown";
import { downloadFile } from "@/lib/download";
import { todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import { MAX_HORIZON_LENGTH } from "@/services/investment-analysis.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Portfolio } from "@/types/investment";

import { buildPrompt, hasPositions } from "./analysis-prompt";
import { useAnalysisStream, type AnalysisStatus } from "./use-analysis-stream";

const STATUS_TEXT: Partial<Record<AnalysisStatus, string>> = {
  preparing: "Juntando cotações e proventos…",
  thinking: "A IA está estudando a carteira. Costuma levar de 1 a 3 minutos.",
  writing: "Escrevendo…",
  done: "Análise pronta. Ela não fica salva: copie ou baixe se quiser guardar.",
  incomplete: "A resposta passou do tamanho máximo e foi cortada no fim.",
  stopped: "Análise interrompida.",
};

interface AiAnalysisProps {
  assets: Asset[];
  portfolio: Portfolio;
  expenses: Expense[];
  income: Income;
}

/** A análise da carteira feita aqui mesmo: o mesmo prompt do “Prompt para outra IA”, enviado à OpenAI. */
export function AiAnalysis({ assets, portfolio, expenses, income }: AiAnalysisProps) {
  const [horizon, setHorizon] = useState("");
  const { status, text, error, usage, start, stop } = useAnalysisStream();
  const isBusy = status === "preparing" || status === "thinking" || status === "writing";
  const canAnalyze = hasPositions(assets, portfolio);
  const statusText = status === "error" ? error : STATUS_TEXT[status];

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Análise copiada.");
    } catch {
      toast.error("Não foi possível copiar. O navegador não deixou.");
    }
  }

  function handleDownload() {
    downloadFile(text, `rumo-analise-ia-${todayDateValue()}.md`, "text/markdown;charset=utf-8");
    toast.success("Análise baixada.");
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 @2xl:flex-row @2xl:items-end">
        <div className="min-w-0 flex-1">
          <FormField label="Horizonte e tolerância a perdas (opcional)" htmlFor="analysis-horizon">
            <Input
              id="analysis-horizon"
              value={horizon}
              onChange={(event) => setHorizon(event.target.value)}
              maxLength={MAX_HORIZON_LENGTH}
              placeholder="Ex.: daqui a 25 anos; aguento ver a carteira cair 20%"
              disabled={isBusy}
              autoComplete="off"
            />
          </FormField>
        </div>
        {isBusy ? (
          <Button variant="outline" size="lg" onClick={stop}>
            <Square className="h-4 w-4" /> Parar
          </Button>
        ) : (
          <Button
            size="lg"
            onClick={() => void start(() => buildPrompt({ assets, portfolio, expenses, income, horizon }))}
            disabled={!canAnalyze}
          >
            <Sparkles className="h-4 w-4" /> {text ? "Analisar de novo" : "Analisar carteira"}
          </Button>
        )}
      </div>

      {!canAnalyze && <p className="text-[12.5px] text-muted">Cadastre um ativo ou um valor guardado para ter o que analisar.</p>}

      {(statusText || usage) && (
        <p
          role="status"
          aria-live="polite"
          className={cn(
            "flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px]",
            status === "error" ? "text-bad" : "text-muted"
          )}
        >
          {isBusy && <LoaderCircle className="h-4 w-4 flex-none motion-safe:animate-spin" aria-hidden />}
          {statusText && <span>{statusText}</span>}
          {usage && !isBusy && (
            <span className="text-faint">
              {usage.used} de {usage.limit} análises hoje.
            </span>
          )}
        </p>
      )}

      {text && (
        <>
          <article
            aria-label="Análise da carteira"
            aria-busy={isBusy}
            className="rounded-[18px] bg-surface p-4 ring-1 ring-inset ring-line sm:p-6"
          >
            <Markdown text={text} />
          </article>
          {!isBusy && (
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" onClick={() => void handleCopy()}>
                <Copy className="h-4 w-4" /> Copiar resposta
              </Button>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4" /> Baixar .md
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
