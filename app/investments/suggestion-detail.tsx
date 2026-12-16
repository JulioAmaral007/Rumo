import { ArrowRight } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import { METHODS_BY_ASSET, type PriceCeilingMethodId } from "@/services/price-ceiling.service";
import type { RankedSuggestion } from "@/services/suggestion.service";

import { CeilingAxis, type AxisMethod } from "./ceiling-axis";
import { sendToCeiling } from "./ceiling-prefill";
import { getSuggestionKey } from "./suggestion-row";

const METHOD_NAMES: Record<PriceCeilingMethodId, string> = { bazin: "Bazin", graham: "Graham", gordon: "Gordon" };
const yieldFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Leva os números da sugestão para a calculadora e rola até ela. Só ação e FII têm calculadora. */
function openInCeiling(ranked: RankedSuggestion): void {
  const { suggestion } = ranked;
  if (suggestion.kind !== "stock" && suggestion.kind !== "fii") return;
  sendToCeiling({
    ticker: suggestion.ticker,
    asset: suggestion.kind,
    price: suggestion.price,
    dividends: suggestion.dividends,
    eps: suggestion.eps,
    bvps: suggestion.bvps,
    facts: suggestion.facts,
  });
  // Espera a calculadora abrir (ela começa dobrada) antes de rolar até o título.
  requestAnimationFrame(() => {
    const isReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.getElementById("preco-teto")?.scrollIntoView({ behavior: isReduced ? "auto" : "smooth", block: "start" });
  });
}

function SourceLink({ source }: { source: string }) {
  if (!/^https?:\/\//i.test(source)) return <span>{source}</span>;
  return (
    <a href={source} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-2">
      {source.replace(/^https?:\/\/(www\.)?/i, "")}
    </a>
  );
}

function ceilingAxisMethods(ranked: RankedSuggestion): AxisMethod[] {
  const lowestId = ranked.ceiling?.lowest?.id;
  return (ranked.ceiling?.methods ?? []).flatMap((method) =>
    method.value === null
      ? []
      : [{ id: method.id, value: method.value, isCeiling: method.id === lowestId, isIgnored: false }],
  );
}

/** Os detalhes do candidato escolhido: o eixo dos métodos, por que está na lista, o que pode dar errado e as fontes. */
export function SuggestionDetail({ ranked, researchedAt }: { ranked: RankedSuggestion; researchedAt: string }) {
  const { suggestion } = ranked;
  const isFixed = suggestion.kind === "fixed";
  const facts = isFixed
    ? [
        { label: "Tipo", value: suggestion.instrument },
        { label: "Emissor", value: suggestion.issuer },
        { label: "Liquidez", value: suggestion.liquidity },
        ...suggestion.facts,
      ]
    : suggestion.facts;
  const dividendYield =
    !isFixed && suggestion.dividends !== null && suggestion.price > 0 ? suggestion.dividends / suggestion.price : null;
  const subtitle = isFixed
    ? `${suggestion.instrument} · ${suggestion.issuer}`
    : dividendYield !== null
      ? `${yieldFormat.format(dividendYield * 100)}% de dividend yield em 12 meses`
      : null;
  const unavailable = (ranked.ceiling?.methods ?? []).filter((method) => method.value === null);
  const hasAxis = ranked.ceiling !== null && ceilingAxisMethods(ranked).length > 0;
  const canOpen = suggestion.kind === "stock" || suggestion.kind === "fii";

  return (
    <article
      aria-label={`${getSuggestionKey(ranked)}, detalhes`}
      className="flex min-w-0 flex-col gap-5 rounded-[18px] border border-line bg-sunken p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h3 className="display flex flex-wrap items-baseline gap-x-2.5 text-[28px] leading-none font-bold tracking-[-0.03em] text-ink">
            {getSuggestionKey(ranked)}
            {!isFixed && <span className="text-[16px] font-medium tracking-normal text-muted">{suggestion.name}</span>}
          </h3>
          {subtitle && <p className="text-[13px] text-muted">{subtitle}</p>}
        </div>
        {canOpen && (
          <button
            type="button"
            onClick={() => openInCeiling(ranked)}
            className="flex min-h-11 items-center gap-1.5 rounded-full border border-line px-4 text-[14px] font-medium text-ink transition-colors hover:bg-raised"
          >
            Abrir no Preço teto
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </button>
        )}
      </div>

      {hasAxis && ranked.ceiling && !isFixed && (
        <figure className="flex flex-col gap-2">
          <figcaption className="text-[13px] font-semibold text-muted">
            {METHODS_BY_ASSET[suggestion.kind === "fii" ? "fii" : "stock"].length > 1 ? "Três métodos, um teto" : "O teto de Bazin"}
          </figcaption>
          <CeilingAxis price={suggestion.price} methods={ceilingAxisMethods(ranked)} />
          {unavailable.length > 0 && (
            <p className="text-[12px] leading-snug text-muted">
              {unavailable.map((method) => (
                <span key={method.id} className="block">
                  <strong className="font-semibold text-ink">{METHOD_NAMES[method.id]} sem resultado:</strong> {method.missing}
                </span>
              ))}
            </p>
          )}
        </figure>
      )}

      <div className="flex flex-col gap-1.5">
        <h4 className="text-[13px] font-semibold text-muted">Por que está na lista</h4>
        <p className="text-[15px] leading-relaxed text-ink">{suggestion.reason}</p>
      </div>

      <div className="flex flex-col gap-2">
        <h4 className="text-[13px] font-semibold text-muted">O que pode dar errado</h4>
        <p className="rounded-xl border border-bad/25 bg-bad/10 px-3.5 py-3 text-[13px] leading-relaxed text-ink">{suggestion.risks}</p>
      </div>

      {facts.length > 0 && (
        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-[repeat(auto-fit,minmax(130px,1fr))]">
          {facts.map((fact) => (
            <div key={fact.label} className={cn("flex flex-col gap-0.5 bg-surface px-3.5 py-3")}>
              <dt className="text-[12px] text-muted">{fact.label}</dt>
              <dd className="money text-[15px] font-bold text-ink">{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}

      {suggestion.sources.length > 0 && (
        <p className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px] text-muted">
          <span>Fontes lidas em {researchedAt}:</span>
          {suggestion.sources.map((source) => (
            <SourceLink key={source} source={source} />
          ))}
        </p>
      )}
      {!isFixed && suggestion.dividends !== null && (
        <p className="text-[12px] text-faint">
          Dividendos de 12 meses na pesquisa: <span className="money">{formatCurrencyBRL(suggestion.dividends)}</span> por{" "}
          {suggestion.kind === "fii" ? "cota" : "ação"}, brutos.
        </p>
      )}
    </article>
  );
}
