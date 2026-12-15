import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { PriceCeilingMethodId } from "@/services/price-ceiling.service";
import { getMargin, type RankedSuggestion } from "@/services/suggestion.service";
import type { Suggestion } from "@/types/suggestion";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

const METHOD_NAMES: Record<PriceCeilingMethodId, string> = { bazin: "Bazin", graham: "Graham", gordon: "Gordon" };

/** Em palavras, para a cor só reforçar: com margem ou acima do valor. */
function MarginPill({ margin }: { margin: number }) {
  const hasMargin = margin > 0;
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
        hasMargin ? "bg-lime-soft text-good" : "bg-raised text-bad"
      )}
    >
      {hasMargin
        ? `Margem de ${percentFormat.format(margin * 100)}%`
        : `Sem margem · ${percentFormat.format(Math.abs(margin) * 100)}% acima`}
    </span>
  );
}

function Headline({ suggestion }: { suggestion: Suggestion }) {
  if (suggestion.kind === "fixed") {
    return (
      <p className="money text-[17px] font-semibold text-ink">
        {suggestion.rate}
        <span className="block text-right text-[12px] font-normal text-muted">{suggestion.maturity}</span>
      </p>
    );
  }
  return (
    <p className="money text-[17px] font-semibold text-ink">
      {formatCurrencyBRL(suggestion.price)}
      <span className="block text-right text-[12px] font-normal text-muted">cotação na pesquisa</span>
    </p>
  );
}

function Ceiling({ ranked }: { ranked: RankedSuggestion }) {
  const lowest = ranked.ceiling?.lowest;
  if (!ranked.ceiling) return null;
  const margin = getMargin(ranked);
  if (!lowest || lowest.value === null || margin === null) {
    return <p className="text-[13px] text-muted">Sem preço teto: faltam dividendos, LPA ou VPA na pesquisa.</p>;
  }
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
      <span>
        {METHOD_NAMES[lowest.id]} (o menor valor): <span className="money font-semibold text-ink">{formatCurrencyBRL(lowest.value)}</span>
      </span>
      <MarginPill margin={margin} />
    </p>
  );
}

function Details({ ranked }: { ranked: RankedSuggestion }) {
  const { suggestion } = ranked;
  const facts =
    suggestion.kind === "fixed"
      ? [
          { label: "Tipo", value: suggestion.instrument },
          { label: "Emissor", value: suggestion.issuer },
          { label: "Liquidez", value: suggestion.liquidity },
          ...suggestion.facts,
        ]
      : suggestion.facts;
  return (
    <details className="group text-[13px] text-muted">
      <summary className="inline-flex min-h-[44px] cursor-pointer items-center text-[13px] font-medium text-ink underline-offset-4 hover:underline">
        Detalhes e riscos
      </summary>
      <div className="flex flex-col gap-3 pb-2">
        {ranked.ceiling && (
          <ul className="flex flex-col gap-1">
            {ranked.ceiling.methods.map((method) => (
              <li key={method.id} className="flex justify-between gap-3">
                <span>{METHOD_NAMES[method.id]}</span>
                <span className="money text-ink">{method.value === null ? "—" : formatCurrencyBRL(method.value)}</span>
              </li>
            ))}
          </ul>
        )}
        {facts.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
            {facts.map((fact) => (
              <div key={fact.label} className="contents">
                <dt>{fact.label}</dt>
                <dd className="text-right text-ink">{fact.value}</dd>
              </div>
            ))}
          </dl>
        )}
        <p>
          <span className="font-semibold text-ink">Riscos: </span>
          {suggestion.risks}
        </p>
        {suggestion.sources.length > 0 && (
          <p className="break-words text-[12px] text-faint">Fontes: {suggestion.sources.join(" · ")}</p>
        )}
      </div>
    </details>
  );
}

/** Um candidato: posição, nome, o que o torna interessante e, abaixo, os detalhes a conferir. */
export function SuggestionRow({ ranked }: { ranked: RankedSuggestion }) {
  const { suggestion } = ranked;
  const title = "ticker" in suggestion ? suggestion.ticker : suggestion.name;
  return (
    <li className="flex gap-3 border-t border-line pt-4 first:border-t-0 first:pt-0">
      <span
        aria-label={`Posição ${ranked.position}`}
        className="mt-0.5 flex h-7 w-7 flex-none items-center justify-center rounded-full bg-raised text-[13px] font-semibold text-ink"
      >
        {ranked.position}
      </span>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px] font-semibold text-ink">
              {title}
              {ranked.isOwned && (
                <span className="rounded-full bg-raised px-2 py-0.5 text-[11px] font-medium text-muted">Na carteira</span>
              )}
            </h3>
            {"ticker" in suggestion && <p className="text-[12.5px] text-muted">{suggestion.name}</p>}
            {suggestion.kind === "fixed" && (
              <p className="text-[12.5px] text-muted">
                {suggestion.instrument} · {suggestion.issuer}
              </p>
            )}
          </div>
          <Headline suggestion={suggestion} />
        </div>
        <Ceiling ranked={ranked} />
        <p className="text-[13.5px] leading-relaxed text-ink">{suggestion.reason}</p>
        <Details ranked={ranked} />
      </div>
    </li>
  );
}
