"use client";

import { useState } from "react";
import { Copy, FileSpreadsheet, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/download";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { isManualClass } from "@/schemas/asset.schema";
import * as assetService from "@/services/asset.service";
import * as exportService from "@/services/investment-export.service";
import * as investmentService from "@/services/investment.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Income } from "@/types/income";
import type { Portfolio } from "@/types/investment";

import { describeAssetClass } from "../investments/asset-format";
import { buildPrompt, fetchQuotes, hasPositions as checkPositions } from "./analysis-prompt";
import { SettingsBlock } from "./settings-section";

const CSV_TYPE = "text/csv;charset=utf-8";
const MARKDOWN_TYPE = "text/markdown;charset=utf-8";
const EXPORT_ERROR = "Não foi possível gerar o arquivo. Tente de novo.";

interface InvestmentsExportProps {
  assets: Asset[];
  portfolio: Portfolio;
  expenses: Expense[];
  income: Income;
}

export function InvestmentsExport({ assets, portfolio, expenses, income }: InvestmentsExportProps) {
  const [isExporting, setIsExporting] = useState(false);
  const hasPositions = checkPositions(assets, portfolio);

  async function handleExportPositions() {
    setIsExporting(true);
    try {
      const today = todayDateValue();
      const quotes = await fetchQuotes(assets);
      const summary = assetService.summarizeAssets(assets, new Map(quotes.map((quote) => [quote.symbol, quote])));
      const reserve = investmentService.summarizePortfolio(portfolio, currentMonthKey(today));
      const csv = exportService.buildPositionCsv(summary, reserve, describeAssetClass);
      downloadFile(csv, `rumo-investimentos-${today}.csv`, CSV_TYPE);

      const quotedSymbols = new Set(quotes.filter((quote) => quote.price).map((quote) => quote.symbol));
      const isMissingQuote = summary.groups
        .flatMap((group) => group.positions)
        .some(({ asset }) => !isManualClass(asset.assetClass) && !quotedSymbols.has(asset.ticker));
      if (isMissingQuote) toast.warning("Planilha baixada, mas há ativo sem cotação. Veja a coluna “Origem do preço”.");
      else toast.success("Planilha baixada.");
    } catch (error) {
      console.error("[export:positions]", error);
      toast.error(EXPORT_ERROR);
    } finally {
      setIsExporting(false);
    }
  }

  function handleExportOperations() {
    try {
      const csv = exportService.buildOperationsCsv(assets, describeAssetClass);
      downloadFile(csv, `rumo-operacoes-${todayDateValue()}.csv`, CSV_TYPE);
      toast.success("Planilha baixada.");
    } catch (error) {
      console.error("[export:operations]", error);
      toast.error(EXPORT_ERROR);
    }
  }

  async function handleAnalysis(action: "download" | "copy") {
    setIsExporting(true);
    try {
      const prompt = await buildPrompt({ assets, portfolio, expenses, income });
      if (action === "copy") {
        await navigator.clipboard.writeText(prompt);
        toast.success("Prompt copiado. Cole na sua IA.");
      } else {
        downloadFile(prompt, `rumo-analise-${todayDateValue()}.md`, MARKDOWN_TYPE);
        toast.success("Arquivo baixado. Envie para a sua IA.");
      }
    } catch (error) {
      console.error("[export:analysis]", error);
      toast.error(action === "copy" ? "Não foi possível copiar. O navegador não deixou." : EXPORT_ERROR);
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <>
      <SettingsBlock
        title="Investimentos em planilha"
        description="CSV, abre no Excel: a posição de hoje, com a reserva, ou as compras e vendas."
      >
        <Button variant="outline" onClick={() => void handleExportPositions()} disabled={!hasPositions || isExporting}>
          <FileSpreadsheet className="h-4 w-4" /> Exportar posição
        </Button>
        <Button variant="outline" onClick={handleExportOperations} disabled={assets.length === 0}>
          <FileSpreadsheet className="h-4 w-4" /> Exportar operações
        </Button>
      </SettingsBlock>

      <SettingsBlock
        title="Prompt para outra IA"
        description="O mesmo texto da análise com IA, para colar no chat que você preferir. Vai só para onde você colar ou enviar; o objetivo já vai (acumular patrimônio e se aposentar); preencha o horizonte e a tolerância a perdas no arquivo antes."
      >
        <Button variant="outline" onClick={() => void handleAnalysis("download")} disabled={!hasPositions || isExporting}>
          <Sparkles className="h-4 w-4" /> Exportar para IA
        </Button>
        <Button variant="outline" onClick={() => void handleAnalysis("copy")} disabled={!hasPositions || isExporting}>
          <Copy className="h-4 w-4" /> Copiar prompt
        </Button>
      </SettingsBlock>
    </>
  );
}
