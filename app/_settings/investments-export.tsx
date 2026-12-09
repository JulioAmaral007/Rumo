"use client";

import { useState } from "react";
import { Copy, FileSpreadsheet, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { downloadFile } from "@/lib/download";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { isManualClass } from "@/schemas/asset.schema";
import * as performanceService from "@/services/asset-performance.service";
import * as assetService from "@/services/asset.service";
import * as expenseService from "@/services/expense.service";
import * as analysisService from "@/services/investment-analysis.service";
import * as exportService from "@/services/investment-export.service";
import * as investmentService from "@/services/investment.service";
import * as overviewService from "@/services/overview.service";
import type { Asset } from "@/types/asset";
import type { Expense } from "@/types/expense";
import type { Portfolio } from "@/types/investment";
import type { DividendsResult, Quote, QuotesResult } from "@/types/market";

import { describeAssetClass, latestQuoteReference } from "../investments/asset-format";
import { dividendsUrl, quotesUrl } from "../investments/market-urls";

const CSV_TYPE = "text/csv;charset=utf-8";
const MARKDOWN_TYPE = "text/markdown;charset=utf-8";
const EXPORT_ERROR = "Não foi possível gerar o arquivo. Tente de novo.";

interface InvestmentsExportProps {
  assets: Asset[];
  portfolio: Portfolio;
  expenses: Expense[];
}

/** Sem resposta, a exportação sai assim mesmo: o preço digitado ou o médio, dito na coluna de origem. */
async function fetchJson<T>(url: string | null): Promise<T | null> {
  if (!url) return null;
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()) as T;
  } catch (error) {
    console.error("[export:market]", error);
    return null;
  }
}

async function fetchQuotes(assets: Asset[]): Promise<Quote[]> {
  return (await fetchJson<QuotesResult>(quotesUrl(assets)))?.quotes ?? [];
}

/** O mesmo endereço da tela de investimentos: o cache da brapi vale, e a exportação não gasta outra consulta. */
async function fetchMarket(assets: Asset[]) {
  const [quotes, dividends] = await Promise.all([fetchQuotes(assets), fetchJson<DividendsResult>(dividendsUrl(assets))]);
  return { quotes, events: dividends?.events ?? [] };
}

export function InvestmentsExport({ assets, portfolio, expenses }: InvestmentsExportProps) {
  const [isExporting, setIsExporting] = useState(false);
  const hasPositions =
    portfolio.items.length > 0 || assets.some((asset) => assetService.getHolding(asset.operations).quantity > 0);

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

  /** O prompt com a carteira de hoje; as cotações e os proventos vêm do cache, como na tela de investimentos. */
  async function buildPrompt(): Promise<string> {
    const today = todayDateValue();
    const month = currentMonthKey(today);
    const { quotes, events } = await fetchMarket(assets);
    const summary = assetService.summarizeAssets(assets, new Map(quotes.map((quote) => [quote.symbol, quote])));
    const reserve = investmentService.summarizePortfolio(portfolio, month);
    const payments = assetService.getDividendPayments(assets, events, today);
    const coverage = overviewService.getReserve(portfolio, assets, expenseService.summarizeMonth(expenses, month), month);

    return analysisService.buildAnalysisPrompt({
      today,
      assets,
      summary,
      reserve,
      rates: { cdiRate: portfolio.cdiRate, cdiPercent: portfolio.cdiPercent },
      limits: assetService.getAllocationChecks(summary, reserve.total),
      dividends: assetService.summarizeDividends(payments, month),
      contributions: assetService.summarizeContributions(assets, month),
      coverage,
      reserveCheck: overviewService.getReserveCheck(coverage),
      performance: performanceService.getPerformance(assets, summary, payments, portfolio.cdiRate, today),
      tax: performanceService.estimateSaleTax(summary, today),
      quotesReference: latestQuoteReference(summary),
      describeClass: describeAssetClass,
    });
  }

  async function handleAnalysis(action: "download" | "copy") {
    setIsExporting(true);
    try {
      const prompt = await buildPrompt();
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
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <p className="text-[14px] text-muted">
          Investimentos em planilha (CSV, abre no Excel): a posição de hoje, com a reserva, ou as compras e vendas.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => void handleExportPositions()} disabled={!hasPositions || isExporting}>
            <FileSpreadsheet className="h-4 w-4" /> Exportar posição
          </Button>
          <Button variant="outline" onClick={handleExportOperations} disabled={assets.length === 0}>
            <FileSpreadsheet className="h-4 w-4" /> Exportar operações
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-[14px] text-muted">
          Análise com IA: a carteira de hoje, seus limites, proventos e aportes, junto de um prompt que pede o olhar de um
          investidor sênior (diagnóstico, ajustes, alternativas e plano de aporte). Vai só para onde você colar ou enviar;
          preencha seu objetivo e horizonte no arquivo antes.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button variant="outline" onClick={() => void handleAnalysis("download")} disabled={!hasPositions || isExporting}>
            <Sparkles className="h-4 w-4" /> Exportar para IA
          </Button>
          <Button variant="outline" onClick={() => void handleAnalysis("copy")} disabled={!hasPositions || isExporting}>
            <Copy className="h-4 w-4" /> Copiar prompt
          </Button>
        </div>
      </div>
    </div>
  );
}
