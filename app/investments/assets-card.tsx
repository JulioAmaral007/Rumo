"use client";

import { useState } from "react";
import { ArrowDownRight, ArrowUpRight, Briefcase, Loader2, Plus, RotateCw, TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Sheet } from "@/components/ui/sheet";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { CONCENTRATION_SHARE, getConcentration } from "@/services/asset.service";
import type { AssetGroup, AssetPosition, AssetSummary } from "@/types/asset";
import type { PortfolioSummary } from "@/types/investment";
import type { QuotesResult } from "@/types/market";

import { AllocationLimits } from "./allocation-limits";
import { AssetDetails } from "./lazy-forms";
import {
  CLASS_INFO,
  describeQuoteProblem,
  formatChange,
  formatQuantity,
  formatReference,
  formatShare,
  formatSigned,
} from "./asset-format";
import { ReserveGroup } from "./reserve-group";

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
  return `Cotações da brapi com referência ${range} (horário de Brasília).${undated}`;
}

function QuoteNotice({ summary, quotes }: { summary: AssetSummary; quotes: QuotesStatus }) {
  const { result, isLoading, failed, onReload } = quotes;
  const reference = describeReference(summary);
  const missing = result?.missing ?? [];
  const warnings = [
    failed ? "Não foi possível buscar as cotações. Confira a internet." : null,
    !failed && result?.problem ? describeQuoteProblem(result.problem) : null,
    missing.length > 0 ? `Sem cotação na brapi: ${missing.join(", ")}. Confira o código.` : null,
  ].filter((warning): warning is string => warning !== null);

  const usage = result?.usage;

  if (!reference && warnings.length === 0 && !usage && !isLoading) return null;

  return (
    <div className="mb-3 rounded-2xl bg-sunken px-4 py-3" role="status">
      {isLoading ? (
        <p className="flex items-center gap-2 text-[13px] text-muted">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando cotações…
        </p>
      ) : (
        reference && <p className="text-[13px] text-muted">{reference}</p>
      )}
      {!isLoading && usage && (
        <p className="money mt-1 text-[12px] text-faint first:mt-0">
          Requisições à brapi hoje: {usage.used} de {usage.limit}.
        </p>
      )}
      {!isLoading &&
        warnings.map((warning) => (
          <p key={warning} className="mt-1 flex items-start gap-2 text-[13px] text-bad first:mt-0">
            <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden /> {warning}
          </p>
        ))}
      {!isLoading && warnings.length > 0 && (
        <Button variant="outline" size="sm" onClick={onReload} className="mt-2.5">
          <RotateCw className="h-3.5 w-3.5" /> Tentar de novo
        </Button>
      )}
    </div>
  );
}

/** Uma linha discreta quando um ativo de renda variável pesa demais na carteira. */
function ConcentrationNote({ summary }: { summary: AssetSummary }) {
  const concentration = getConcentration(summary);
  if (!concentration) return null;

  return (
    <p role="note" className="mt-4 flex items-start gap-2 rounded-2xl bg-sunken px-4 py-3 text-[13px] text-muted">
      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none text-bad" aria-hidden />
      <span>
        <strong className="font-semibold text-ink">{concentration.ticker}</strong> é{" "}
        <strong className="money font-semibold text-ink">{formatShare(concentration.share)}</strong> dos seus ativos,
        acima de {formatShare(CONCENTRATION_SHARE)}. Concentrar muito num só aumenta o risco da carteira.
      </span>
    </p>
  );
}

const rowClass =
  "flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-[14px] px-2 py-2.5 text-left transition-colors hover:bg-sunken";

function PositionRow({ position, onOpen }: { position: AssetPosition; onOpen: () => void }) {
  const { asset, quantity, averagePrice, value, gain, gainShare, priceSource } = position;
  const Arrow = gain < 0 ? ArrowDownRight : ArrowUpRight;

  return (
    <li className="border-t border-line">
      <button type="button" onClick={onOpen} title="Ver e editar" className={rowClass}>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium text-ink">{asset.ticker}</span>
          <span className="money block text-[12px] text-muted">
            {formatQuantity(quantity)} × {formatCurrencyBRL(averagePrice)}
            <span className="hidden @sm:inline"> de preço médio</span>
          </span>
        </span>
        <span className="flex-none text-right">
          <span className="money block text-[15px] font-semibold text-ink">{formatCurrencyBRL(value)}</span>
          {priceSource === "cost" ? (
            <span className="block text-[12px] text-faint">sem preço atual</span>
          ) : (
            <span
              className={cn("money flex items-center justify-end gap-0.5 text-[12px]", gain < 0 ? "text-bad" : "text-good")}
            >
              <Arrow className="h-3.5 w-3.5 flex-none" aria-hidden />
              <span className="mr-1 hidden @sm:inline">{formatSigned(gain)} ·</span>
              {formatChange(gainShare)}
              {priceSource === "manual" && <span className="ml-1 text-faint">digitado</span>}
            </span>
          )}
        </span>
        <span className="sr-only">, ver e editar</span>
      </button>
    </li>
  );
}

function Group({ group, onOpen }: { group: AssetGroup; onOpen: (id: string) => void }) {
  const info = CLASS_INFO[group.assetClass];
  return (
    <section className="mt-5 first:mt-0">
      <h3 className="flex items-center gap-2.5 px-2 pb-2">
        <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", info.color)} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-[13px] font-medium text-muted">{info.label}</span>
        <span className="money flex-none text-[13px] font-semibold text-ink">{formatCurrencyBRL(group.value)}</span>
      </h3>
      <ul>
        {group.positions.map((position) => (
          <PositionRow key={position.asset.id} position={position} onOpen={() => onOpen(position.asset.id)} />
        ))}
      </ul>
    </section>
  );
}

interface AssetsCardProps {
  summary: AssetSummary;
  /** A reserva de emergência (guardado a CDI) de hoje: é uma classe da lista e entra na base dos limites. */
  reserve: PortfolioSummary;
  quotes: QuotesStatus;
  /** Abre o formulário de ativo novo, que é da página. */
  onAdd: () => void;
  className?: string;
}

/** Ações, FIIs, ETFs, Tesouro, cripto, internacionais e a reserva de emergência como estão hoje, com os limites. */
export function AssetsCard({ summary, reserve, quotes, onAdd, className }: AssetsCardProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const { groups, closed } = summary;
  const isFirstUse = groups.length === 0 && closed.length === 0 && reserve.firstMonth === null;
  const close = () => setOpenId(null);

  // O painel acompanha o que é gravado: o ativo é procurado de novo a cada desenho.
  const openPosition = groups.flatMap((group) => group.positions).find((item) => item.asset.id === openId) ?? null;
  const openAsset = openPosition?.asset ?? closed.find((asset) => asset.id === openId);

  return (
    <Card id="ativos" className={cn("@container flex flex-col", className)}>
      <CardHeader icon={Briefcase} title="Ativos" aside={isFirstUse ? undefined : "hoje"} />

      {isFirstUse ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-3.5 rounded-[20px] border border-dashed border-ink/20 px-4 py-10 text-center">
          <p className="max-w-sm text-[13px] text-muted">
            Cadastre suas ações, fundos imobiliários, ETFs, títulos do Tesouro e a reserva de emergência para ver quanto
            valem hoje e quanto pagaram de proventos.
          </p>
          <Button onClick={onAdd}>
            <Plus className="h-[18px] w-[18px]" /> Adicionar um ativo
          </Button>
        </div>
      ) : (
        <>
          <QuoteNotice summary={summary} quotes={quotes} />
          {groups.map((group) => (
            <Group key={group.assetClass} group={group} onOpen={setOpenId} />
          ))}
          <ReserveGroup reserve={reserve} />
          <AllocationLimits summary={summary} savings={reserve.total} />
          <ConcentrationNote summary={summary} />
          {closed.length > 0 && (
            <section className="mt-5 first:mt-0">
              <h3 className="px-2 pb-2 text-[13px] font-medium text-muted">Vendidos</h3>
              <ul className="flex flex-wrap gap-2 px-2">
                {closed.map((asset) => (
                  <li key={asset.id}>
                    <Button variant="outline" size="sm" onClick={() => setOpenId(asset.id)}>
                      {asset.ticker}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {openAsset && (
        <Sheet title={openAsset.ticker} onClose={close}>
          <AssetDetails key={openAsset.id} asset={openAsset} position={openPosition} onDelete={close} />
        </Sheet>
      )}
    </Card>
  );
}
