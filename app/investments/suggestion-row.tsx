import { cn, formatCurrencyBRL } from "@/lib/utils";
import { getMargin, getRankPosition, type RankedSuggestion } from "@/services/suggestion.service";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });

/** A chave de um candidato dentro da classe: o ticker, ou o nome na renda fixa. */
export function getSuggestionKey(ranked: RankedSuggestion): string {
  const { suggestion } = ranked;
  return "ticker" in suggestion ? suggestion.ticker : suggestion.name;
}

/** Os números da régua: de 60% de margem até o teto. O traço claro é o teto, o ponto é a cotação. */
const RULER_TICKS = [
  { left: 0, label: "60% abaixo" },
  { left: 33.3, label: "40%" },
  { left: 66.7, label: "20%" },
] as const;

const ROW_GRID = "grid grid-cols-[28px_minmax(0,1fr)_auto] items-center gap-x-3.5 gap-y-2 @xl:grid-cols-[28px_minmax(88px,118px)_minmax(0,1fr)_64px]";

/** O cabeçalho da régua: só onde cabe a régua ao lado do nome. */
export function RankHeader() {
  return (
    <div aria-hidden className={cn(ROW_GRID, "hidden px-3.5 pb-1.5 text-[11px] text-muted @xl:grid")}>
      <span />
      <span />
      <div className="relative h-3.5">
        {RULER_TICKS.map((tick) => (
          <span key={tick.label} className="absolute -translate-x-1/2 first:translate-x-0" style={{ left: `${tick.left}%` }}>
            {tick.label}
          </span>
        ))}
        <span className="absolute right-0 font-semibold text-ink">teto</span>
      </div>
      <span className="text-right">margem</span>
    </div>
  );
}

/** A régua de uma linha: quanto mais longo o trecho verde, mais desconto até o teto. */
function RankRuler({ position, hasMargin, isSelected }: { position: number; hasMargin: boolean; isSelected: boolean }) {
  return (
    <span aria-hidden className="relative block h-4">
      <span className="absolute inset-x-0 top-[5px] h-1.5 rounded-full bg-ink/5" />
      <span
        className={cn("motion-size absolute top-[5px] right-0 h-1.5 rounded-l-full", hasMargin ? "bg-slice-1/45" : "bg-bad/45")}
        style={{ left: `${position}%` }}
      />
      <span className="absolute inset-y-0 right-0 w-0.5 rounded-[1px] bg-ink" />
      <span
        className={cn(
          "motion-size absolute top-px box-border h-3.5 w-3.5 rounded-full border-[3px] bg-ink",
          isSelected ? "border-good" : "border-surface",
        )}
        style={{ left: `calc(${position}% - 7px)` }}
      />
    </span>
  );
}

interface SuggestionRowProps {
  ranked: RankedSuggestion;
  isSelected: boolean;
  onSelect: (key: string) => void;
}

/** Um candidato em linha: posição, nome, a régua cotação × teto e a margem. Tocar abre os detalhes ao lado. */
export function SuggestionRow({ ranked, isSelected, onSelect }: SuggestionRowProps) {
  const { suggestion } = ranked;
  const key = getSuggestionKey(ranked);
  const margin = getMargin(ranked);
  const ceiling = ranked.ceiling?.lowest?.value ?? null;
  const hasRuler = suggestion.kind !== "fixed" && margin !== null && ceiling !== null && ceiling > 0;
  const hasMargin = margin !== null && margin > 0;
  const subtitle = "ticker" in suggestion ? suggestion.name : `${suggestion.instrument} · ${suggestion.issuer}`;
  const caption =
    suggestion.kind === "fixed"
      ? `${suggestion.rate} · ${suggestion.maturity}`
      : hasRuler
        ? `${formatCurrencyBRL(suggestion.price)} · teto ${formatCurrencyBRL(ceiling)}`
        : `${formatCurrencyBRL(suggestion.price)} · ${ranked.ceiling ? "faltam dados para o teto" : "sem preço teto"}`;

  return (
    <li>
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={() => onSelect(key)}
        className={cn(
          ROW_GRID,
          "min-h-[72px] w-full cursor-pointer rounded-[14px] border px-3.5 py-2.5 text-left transition-colors",
          isSelected ? "border-good bg-sunken" : "border-line hover:border-muted",
        )}
      >
        <span
          aria-label={`Posição ${ranked.position}`}
          className={cn(
            "grid h-7 w-7 place-items-center rounded-full text-[12px] font-bold",
            isSelected ? "bg-ink text-on-ink" : "bg-raised text-ink",
          )}
        >
          {ranked.position}
        </span>
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="flex items-center gap-2">
            <span className="display truncate text-[16px] font-bold text-ink">{key}</span>
            {ranked.isOwned && (
              <span className="flex-none rounded-full bg-raised px-2 py-0.5 text-[10px] font-medium text-muted">Na carteira</span>
            )}
          </span>
          <span className="truncate text-[12px] text-muted">{subtitle}</span>
        </span>
        <span className="col-span-3 order-last flex min-w-0 flex-col gap-1.5 @xl:order-none @xl:col-span-1">
          {hasRuler && margin !== null && <RankRuler position={getRankPosition(margin)} hasMargin={hasMargin} isSelected={isSelected} />}
          <span className="text-[12px] text-muted">{caption}</span>
        </span>
        <span className={cn("money text-right text-[20px] font-bold tracking-[-0.02em]", hasMargin ? "text-good" : margin !== null ? "text-bad" : "text-muted")}>
          {margin === null ? "—" : `${margin < 0 ? "−" : ""}${percentFormat.format(Math.abs(margin) * 100)}%`}
        </span>
      </button>
    </li>
  );
}
