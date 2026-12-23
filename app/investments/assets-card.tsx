"use client";

import { memo } from "react";
import { Plus, RotateCw, TriangleAlert, Briefcase } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { CONCENTRATION_SHARE, getConcentration } from "@/services/asset.service";
import { getAssetResultInsight } from "@/services/asset-result.service";
import type { AssetSummary } from "@/types/asset";
import type { QuotesResult } from "@/types/market";
import type { AssetPerformance, TaxEstimate } from "@/types/portfolio-analysis";

import { describeQuoteProblem, formatReference, formatShare, formatShareExact, formatSigned } from "./asset-format";
import { AssetTable } from "./asset-table";
import { describeAssetResult } from "./assets-headline";

const listFormat = new Intl.ListFormat("pt-BR", { type: "conjunction" });

export interface QuotesStatus {
  result: QuotesResult | null;
  isLoading: boolean;
  /** A rota do app não respondeu. */
  failed: boolean;
  onReload: () => void;
}

/** A data de referência das cotações na tela: uma só, ou da mais antiga à mais nova. */
function describeReference(summary: AssetSummary): string | null {
  const times = summary.groups
    .flatMap((group) => group.positions)
    .flatMap((position) => (position.quote ? [position.quote.time] : []));
  if (times.length === 0) return null;
  const dated = times.filter((time): time is string => formatReference(time) !== null).sort();
  const first = formatReference(dated[0] ?? null);
  const last = formatReference(dated.at(-1) ?? null);
  if (!first || !last) return "Cotações da brapi sem data de referência.";
  const range = first === last ? `de ${first}` : `de ${first} a ${last}`;
  const undated = times.length > dated.length ? " Há cotações sem data." : "";
  return `Cotações da brapi ${range} (horário de Brasília).${undated}`;
}

/** Os avisos das cotações: só aparece quando algo deu errado. */
function QuoteNotice({ quotes }: { quotes: QuotesStatus }) {
  const { result, isLoading, failed, onReload } = quotes;
  const missing = result?.missing ?? [];
  const warnings = [
    failed ? "Não foi possível buscar as cotações. Confira a internet." : null,
    !failed && result?.problem ? describeQuoteProblem(result.problem) : null,
    missing.length > 0 ? `Sem cotação na brapi: ${missing.join(", ")}. Confira o código.` : null,
  ].filter((warning): warning is string => warning !== null);

  if (isLoading || warnings.length === 0) return null;

  return (
    <div className="rounded-2xl bg-sunken px-4 py-3" role="status">
      {warnings.map((warning) => (
        <p key={warning} className="mt-1 flex items-start gap-2 text-[12.5px] text-bad first:mt-0">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden /> {warning}
        </p>
      ))}
      <Button variant="outline" size="sm" onClick={onReload} className="mt-2.5">
        <RotateCw className="h-3.5 w-3.5" /> Tentar de novo
      </Button>
    </div>
  );
}

/** Uma linha discreta quando um ativo de renda variável pesa demais na carteira. */
function ConcentrationNote({ summary }: { summary: AssetSummary }) {
  const concentration = getConcentration(summary);
  if (!concentration) return null;

  return (
    <p role="note" className="flex items-start gap-2 rounded-2xl bg-sunken px-4 py-3 text-[12.5px] text-muted">
      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none text-bad" aria-hidden />
      <span>
        <strong className="font-semibold text-ink">{concentration.ticker}</strong> é{" "}
        <strong className="money font-semibold text-ink">{formatShare(concentration.share)}</strong> dos seus ativos,
        acima de {formatShare(CONCENTRATION_SHARE)}. Concentrar muito num só aumenta o risco da carteira.
      </span>
    </p>
  );
}

/** "3 meses" ou "45 dias": o prazo que o número cobre. */
function describeSpan(days: number): string {
  if (days < 60) return `${days} ${days === 1 ? "dia" : "dias"}`;
  return `${Math.round(days / 30)} meses`;
}

/** Como o dinheiro foi contra deixá-lo no CDI, nas mesmas datas. */
function AgainstCdi({ performance, isLoading }: { performance: AssetPerformance; isLoading: boolean }) {
  const { difference, cdiGain, annualReturn, annualCdi, days, firstDate } = performance;
  if (firstDate === null) return null;
  return (
    <div className="flex flex-col gap-0.5 sm:text-right">
      <span className="text-[13px] text-muted">Contra o CDI, em {describeSpan(days)}</span>
      {isLoading ? (
        <span className="text-[13px] text-muted">Buscando cotações…</span>
      ) : (
        <>
          <span className={cn("money text-[19px] font-bold tracking-[-0.02em]", difference < 0 ? "text-bad" : "text-good")}>
            {formatSigned(difference)}
          </span>
          <span className="money text-[13px] text-muted">
            {annualReturn !== null
              ? `${formatShareExact(annualReturn)} ao ano; o CDI, ${formatShareExact(annualCdi)}`
              : `o CDI daria ${formatSigned(cdiGain)}`}
          </span>
        </>
      )}
    </div>
  );
}

/** O rodapé: o que o resultado não conta, o IR de uma venda, e de quando são os preços. */
function describeFootnote(summary: AssetSummary, tax: TaxEstimate, performance: AssetPerformance): string {
  const typed = summary.groups
    .flatMap((group) => group.positions)
    .filter((position) => position.priceSource === "manual")
    .map((position) => position.asset.ticker);
  return [
    "Não conta proventos nem o que já foi vendido.",
    performance.firstDate !== null ? "A comparação com o CDI conta as vendas e os proventos anotados." : null,
    performance.days < 180 ? "É pouco tempo para tirar conclusão de renda variável." : null,
    tax.total > 0
      ? `Vendendo tudo hoje, o resultado depois do IR seria de ${formatSigned(summary.gain - tax.total)} (IR estimado de ${formatCurrencyBRL(tax.total)}).`
      : null,
    describeReference(summary),
    typed.length > 0 ? `${listFormat.format(typed)} com preço digitado por você.` : null,
  ]
    .filter(Boolean)
    .join(" ");
}

interface AssetsCardProps {
  summary: AssetSummary;
  /** A reserva de hoje: entra no patrimônio de que cada classe é uma fatia. */
  savings: number;
  performance: AssetPerformance;
  tax: TaxEstimate;
  quotes: QuotesStatus;
  /** Abre o painel de um ativo, que é da página. */
  onOpen: (id: string) => void;
  /** Abre o formulário de ativo novo, que é da página. */
  onAdd: () => void;
  className?: string;
}

/** Cada ativo com o que custou e o que vale hoje; no título, o que o resultado tem de mais importante. */
export const AssetsCard = memo(function AssetsCard(props: AssetsCardProps) {
  const { summary, savings, performance, tax, quotes, onOpen, onAdd, className } = props;
  const { groups, closed } = summary;
  const hasPositions = groups.length > 0;
  const headline = hasPositions
    ? describeAssetResult(getAssetResultInsight(summary))
    : { title: "Seus ativos", text: "" };

  return (
    <Card id="ativos" className={cn("@container flex flex-col gap-5", className)}>
      <CardTitle
        icon={Briefcase}
        title={headline.title}
        subtitle={headline.text || undefined}
        aside={hasPositions ? <AgainstCdi performance={performance} isLoading={quotes.isLoading && !quotes.result} /> : undefined}
      />
      <QuoteNotice quotes={quotes} />

      {hasPositions ? (
        <AssetTable summary={summary} netWorth={summary.value + savings} onOpen={onOpen} />
      ) : (
        <div className="flex flex-col items-center justify-center gap-3.5 rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Cadastre suas ações, fundos imobiliários, ETFs e títulos do Tesouro para ver quanto valem hoje e quanto
            pagaram de proventos.
          </p>
          <Button onClick={onAdd}>
            <Plus className="h-[18px] w-[18px]" aria-hidden /> Adicionar um ativo
          </Button>
        </div>
      )}

      <ConcentrationNote summary={summary} />
      {closed.length > 0 && (
        <section className="flex flex-wrap items-center gap-2">
          <h3 className="mr-1 text-[13px] font-medium text-muted">Vendidos</h3>
          {closed.map((asset) => (
            <Button key={asset.id} variant="outline" size="sm" onClick={() => onOpen(asset.id)}>
              {asset.ticker}
            </Button>
          ))}
        </section>
      )}
      {hasPositions && <p className="money text-[13px] leading-relaxed text-faint">{describeFootnote(summary, tax, performance)}</p>}
    </Card>
  );
});
