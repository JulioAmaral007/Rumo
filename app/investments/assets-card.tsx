"use client";

import { useCallback, useState } from "react";
import {
  ArrowDownAZ,
  ArrowDownRight,
  ArrowDownWideNarrow,
  ArrowUpRight,
  Briefcase,
  Plus,
  RotateCw,
  TrendingUp,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SortButton } from "@/components/ui/sort-button";
import { Sheet } from "@/components/ui/sheet";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import { CONCENTRATION_SHARE, getConcentration, sortPositions, type PositionOrder } from "@/services/asset.service";
import type { AssetGroup, AssetPosition, AssetSummary } from "@/types/asset";
import type { PortfolioSummary, YieldPoint } from "@/types/investment";
import type { QuotesResult } from "@/types/market";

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
import { CLASS_ICONS } from "./asset-icons";
import { GroupHeading, ROW_BUTTON_CLASS, TableHead } from "./asset-table";
import { ClassBadge } from "./class-badge";
import { FoldPanel } from "./fold";
import { PanelHeader } from "./panel-header";
import { ReserveGroup } from "./reserve-group";

interface QuotesStatus {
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

/** Os avisos das cotações (a data e o uso do dia ficam no topo da página): só aparece quando algo deu errado. */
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
        <p key={warning} className="mt-1 flex items-start gap-2 text-[13px] text-bad first:mt-0">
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
    <p role="note" className="flex items-start gap-2 rounded-2xl bg-sunken px-4 py-3 text-[13px] text-muted">
      <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none text-bad" aria-hidden />
      <span>
        <strong className="font-semibold text-ink">{concentration.ticker}</strong> é{" "}
        <strong className="money font-semibold text-ink">{formatShare(concentration.share)}</strong> dos seus ativos,
        acima de {formatShare(CONCENTRATION_SHARE)}. Concentrar muito num só aumenta o risco da carteira.
      </span>
    </p>
  );
}

/** A barrinha do resultado: o zero no meio, de −50% a +50%; o que passa disso encosta na ponta. */
function ResultBar({ gainShare, hasPrice }: { gainShare: number; hasPrice: boolean }) {
  const span = Math.min(Math.max(Math.abs(gainShare) * 100, 1.5), 50);
  const isDown = gainShare < 0;

  return (
    <span aria-hidden className="relative hidden h-2 rounded-full bg-sunken @3xl:block">
      <span className="absolute -top-1 -bottom-1 left-1/2 w-px bg-faint/60" />
      {hasPrice && (
        <span
          className={cn("absolute inset-y-0 rounded-full motion-size", isDown ? "bg-bad" : "bg-surplus")}
          style={{ left: `${isDown ? 50 - span : 50}%`, width: `${span}%` }}
        />
      )}
    </span>
  );
}

function PositionRow({ position, onOpen }: { position: AssetPosition; onOpen: () => void }) {
  const { asset, quantity, averagePrice, value, gain, gainShare, priceSource } = position;
  const hasPrice = priceSource !== "cost";
  const isDown = gain < 0;
  const Arrow = isDown ? ArrowDownRight : ArrowUpRight;
  const tone = isDown ? "text-bad" : "text-good";
  const note = priceSource === "manual" ? "Preço digitado" : priceSource === "cost" ? "Sem preço atual" : null;

  return (
    <li className="border-t border-line">
      <button type="button" onClick={onOpen} title="Ver e editar" className={ROW_BUTTON_CLASS}>
        <span className="min-w-0">
          <span className="block truncate text-[15px] font-semibold text-ink">{asset.ticker}</span>
          <span className="money block text-[12px] text-muted @3xl:hidden">
            {formatQuantity(quantity)} × {formatCurrencyBRL(averagePrice)}
            <span className="hidden @sm:inline"> de preço médio</span>
          </span>
          {note && <span className="hidden text-[12px] text-muted @3xl:block">{note}</span>}
        </span>

        <span className="money hidden text-[14px] text-muted @3xl:block">
          {formatQuantity(quantity)} × {formatCurrencyBRL(averagePrice)}
        </span>

        <span className="text-right">
          <span className="money block text-[15px] font-semibold text-ink">{formatCurrencyBRL(value)}</span>
          {/* Estreito, o resultado fica embaixo do valor; na tabela larga ele tem coluna própria. */}
          <span className="@3xl:hidden">
            {hasPrice ? (
              <span className={cn("money flex items-center justify-end gap-0.5 text-[12px]", tone)}>
                <Arrow className="h-3.5 w-3.5 flex-none" aria-hidden />
                <span className="mr-1 hidden @sm:inline">{formatSigned(gain)} ·</span>
                {formatChange(gainShare)}
                {priceSource === "manual" && <span className="ml-1 text-faint">digitado</span>}
              </span>
            ) : (
              <span className="block text-[12px] text-faint">sem preço atual</span>
            )}
          </span>
        </span>

        <span className="hidden items-center justify-end gap-2 @3xl:flex">
          {hasPrice ? (
            <>
              <span className={cn("money text-[14px]", tone)}>{formatSigned(gain)}</span>
              <span
                className={cn(
                  "money rounded-full px-2 py-0.5 text-[12px] font-semibold",
                  isDown ? "bg-bad/10 text-bad" : "bg-lime-soft text-good"
                )}
              >
                {formatChange(gainShare)}
              </span>
            </>
          ) : (
            <span className="text-[13px] text-faint">—</span>
          )}
        </span>

        <ResultBar gainShare={gainShare} hasPrice={hasPrice} />
        <span className="sr-only">, ver e editar</span>
      </button>
    </li>
  );
}

const ORDER_OPTIONS = [
  { value: "value", label: "Maior valor", icon: ArrowDownWideNarrow },
  { value: "result", label: "Maior resultado", icon: TrendingUp },
  { value: "name", label: "Nome (A–Z)", icon: ArrowDownAZ },
] as const satisfies readonly { value: PositionOrder; label: string; icon: LucideIcon }[];

interface GroupProps {
  group: AssetGroup;
  netWorth: number;
  order: PositionOrder;
  isCollapsed: boolean;
  onToggle: (assetClass: AssetGroup["assetClass"]) => void;
  onOpen: (id: string) => void;
}

function Group({ group, netWorth, order, isCollapsed, onToggle, onOpen }: GroupProps) {
  const info = CLASS_INFO[group.assetClass];
  return (
    <section className="mt-3 first:mt-0">
      <GroupHeading
        icon={CLASS_ICONS[group.assetClass]}
        name={info.label}
        share={netWorth > 0 ? group.value / netWorth : 0}
        total={group.value}
        isCollapsed={isCollapsed}
        count={group.positions.length}
        onToggle={() => onToggle(group.assetClass)}
      />
      <FoldPanel isCollapsed={isCollapsed}>
        <ul>
          {sortPositions(group.positions, order).map((position) => (
            <PositionRow key={position.asset.id} position={position} onOpen={() => onOpen(position.asset.id)} />
          ))}
        </ul>
      </FoldPanel>
    </section>
  );
}

/** O rodapé: de quando são os preços, o que foi digitado e o que o resultado não conta. */
function describeFootnote(summary: AssetSummary, hasReserve: boolean): string {
  const typed = summary.groups
    .flatMap((group) => group.positions)
    .filter((position) => position.priceSource === "manual")
    .map((position) => position.asset.ticker);
  return [
    describeReference(summary),
    typed.length > 0 ? `${typed.join(" e ")} com preço digitado por você.` : null,
    "O resultado não conta proventos nem o que já foi vendido.",
    hasReserve
      ? "A previsão da reserva usa o CDI digitado em Configurações, sem novos depósitos; IR pela tabela regressiva, sem IOF. LCI e LCA não pagam IR."
      : null,
  ]
    .filter(Boolean)
    .join(" ");
}

interface AssetsCardProps {
  summary: AssetSummary;
  /** A reserva de emergência (guardado a CDI) de hoje: é uma classe da lista. */
  reserve: PortfolioSummary;
  /** Os próximos 12 meses da reserva, no último: o rendimento somado. */
  reserveProjection: YieldPoint | null;
  quotes: QuotesStatus;
  /** Abre o formulário de ativo novo, que é da página. */
  onAdd: () => void;
  className?: string;
}

/** Ações, FIIs, ETFs, Tesouro, cripto, internacionais e a reserva de emergência como estão hoje. */
export function AssetsCard({ summary, reserve, reserveProjection, quotes, onAdd, className }: AssetsCardProps) {
  const [openId, setOpenId] = useState<string | null>(null);
  const [order, setOrder] = useState<PositionOrder>("value");
  // Classes recolhidas: só da tela, não é guardado (volta tudo aberto ao recarregar).
  const [collapsed, setCollapsed] = useState<ReadonlySet<AssetGroup["assetClass"]>>(new Set());
  const toggleGroup = useCallback((assetClass: AssetGroup["assetClass"]) => {
    setCollapsed((current) => {
      const next = new Set(current);
      if (!next.delete(assetClass)) next.add(assetClass);
      return next;
    });
  }, []);
  const { groups, closed } = summary;
  const isFirstUse = groups.length === 0 && closed.length === 0 && reserve.firstMonth === null;
  const close = () => setOpenId(null);
  // As fatias são do patrimônio todo: os ativos e a reserva.
  const netWorth = summary.value + reserve.total;

  // O painel acompanha o que é gravado: o ativo é procurado de novo a cada desenho.
  const positions = groups.flatMap((group) => group.positions);
  const openPosition = positions.find((item) => item.asset.id === openId) ?? null;
  const openAsset = openPosition?.asset ?? closed.find((asset) => asset.id === openId);
  const priced = positions.filter((position) => position.priceSource !== "cost");
  const rising = priced.filter((position) => position.gain > 0).length;
  const falling = priced.filter((position) => position.gain < 0).length;

  return (
    // A lista rola a partir de 1024px (altura máxima só nela, para o card esticar até a altura do vizinho, os limites); a reserva e o rodapé ficam à vista.
    <Card id="ativos" className={cn("@container flex flex-col gap-4", className)}>
      <PanelHeader
        title="Ativos"
        icon={Briefcase}
        aside={
          priced.length > 0 ? (
            <>
              Resultado desde a compra · <strong className="font-semibold text-good">{rising} acima</strong> e{" "}
              <strong className="font-semibold text-bad">{falling} abaixo</strong> do preço médio
            </>
          ) : isFirstUse ? undefined : (
            "hoje"
          )
        }
      >
        {/* Só vale a pena ordenar quando alguma classe tem mais de um ativo. */}
        {groups.some((group) => group.positions.length > 1) && (
          <SortButton subject="ativos" options={ORDER_OPTIONS} value={order} onChange={setOrder} />
        )}
      </PanelHeader>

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
          {(groups.length > 0 || closed.length > 0) && (
            <div className="scroll-pill flex flex-col gap-4 lg:-mr-3 lg:max-h-[44rem] lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3 [&>*]:flex-none">
              <QuoteNotice quotes={quotes} />
              {groups.length > 0 && (
                <div>
                  {/* Os títulos das colunas ficam presos no topo da lista enquanto ela rola. */}
                  <div className="bg-surface lg:sticky lg:top-0 lg:z-10">
                    <TableHead />
                  </div>
                  <div className="pt-1">
                    {groups.map((group) => (
                      <Group
                        key={group.assetClass}
                        group={group}
                        netWorth={netWorth}
                        order={order}
                        isCollapsed={collapsed.has(group.assetClass)}
                        onToggle={toggleGroup}
                        onOpen={setOpenId}
                      />
                    ))}
                  </div>
                </div>
              )}
              <ConcentrationNote summary={summary} />
              {closed.length > 0 && (
                <section>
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
            </div>
          )}
          <ReserveGroup reserve={reserve} projection={reserveProjection} />
          <p className="text-[12px] leading-relaxed text-muted">{describeFootnote(summary, reserve.firstMonth !== null)}</p>
        </>
      )}

      {openAsset && (
        <Sheet
          variant="modal"
          size="lg"
          title={openAsset.ticker}
          subtitle={openPosition?.quote?.name ?? undefined}
          subtitleOnPhone
          badge={<ClassBadge asset={openAsset} />}
          onClose={close}
        >
          <AssetDetails key={openAsset.id} asset={openAsset} position={openPosition} onDelete={close} />
        </Sheet>
      )}
    </Card>
  );
}
