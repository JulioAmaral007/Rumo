import type { ReactNode } from "react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import {
  METHOD_NAMES,
  type GordonSensitivity,
  type PriceCeilingInput,
  type PriceCeilingMethod,
  type PriceCeilingMethodId,
  type PriceCeilingResult,
} from "@/services/price-ceiling.service";

import { CeilingAxis, type AxisMethod } from "./ceiling-axis";

const percentFormat = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 0 });
const numberFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 0, maximumFractionDigits: 2 });


/** Lê o resultado de cima: o menor valor entre os métodos que contam, o quanto a cotação está abaixo e o eixo. */
export function CeilingHero({
  result,
  price,
  priceField,
}: {
  result: PriceCeilingResult;
  price: number | null;
  /** O campo da cotação, que fica sob o número. */
  priceField: ReactNode;
}) {
  const { lowest } = result;
  const margin = lowest?.margin ?? null;
  const hasMargin = margin !== null && margin > 0;
  const counted = result.methods.filter((method) => !method.isIgnored && method.value !== null).length;
  const axisMethods: AxisMethod[] = result.methods.flatMap((method) =>
    method.value === null
      ? []
      : [{ id: method.id, value: method.value, isCeiling: method.id === lowest?.id, isIgnored: method.isIgnored }],
  );

  return (
    <div className="flex flex-wrap items-stretch gap-x-10 gap-y-5 rounded-[18px] border border-lime-line bg-lime-soft p-5 sm:p-6">
      <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-3.5">
        <div className="flex flex-col gap-1.5">
          <span className="eyebrow text-good">Preço teto</span>
          <span className="display text-[clamp(38px,5vw,52px)] leading-none tracking-[-0.04em] text-ink">
            {lowest?.value != null ? formatCurrencyBRL(lowest.value) : "—"}
          </span>
          <span className="text-[14px] text-muted">
            {lowest
              ? counted > 1
                ? `pelo ${METHOD_NAMES[lowest.id]}, o menor dos métodos que contam`
                : `pelo ${METHOD_NAMES[lowest.id]}`
              : "Preencha os números de ao menos um método."}
          </span>
        </div>
        {priceField}
      </div>

      <div className="flex min-w-0 flex-[1_1_380px] flex-col justify-center gap-2.5">
        {lowest && price !== null && margin !== null && lowest.value !== null ? (
          <div className="flex flex-wrap items-baseline gap-x-2.5">
            <span className={cn("display text-[26px] tracking-[-0.02em]", hasMargin ? "text-good" : "text-bad")}>
              {hasMargin ? `${percentFormat.format(margin * 100)}% de margem` : "Sem margem"}
            </span>
            <span className="text-[14px] text-muted">
              {hasMargin
                ? `a cotação é ${percentFormat.format((price / lowest.value) * 100)}% do teto`
                : `a cotação está ${percentFormat.format(Math.abs(margin) * 100)}% acima do teto`}
            </span>
          </div>
        ) : (
          <span className="text-[14px] text-muted">
            {lowest ? "Informe a cotação para ver a margem de segurança." : "Sem resultado ainda."}
          </span>
        )}
        <CeilingAxis price={price} methods={axisMethods} />
      </div>
    </div>
  );
}

function num(value: number | null): string {
  return value === null ? "?" : numberFormat.format(value);
}

/** A conta montada com os números digitados, para ver de onde o valor sai. */
function getCalculation(id: PriceCeilingMethodId, input: PriceCeilingInput): string {
  switch (id) {
    case "bazin":
      return `${num(input.dividends)} ÷ ${num(input.minYield)}%`;
    case "dyMonthly":
      return `${num(input.monthlyDividend)} ÷ ${num(input.monthlyYield)}%`;
    case "dyAnnual":
      return `${num(input.dividends)} ÷ ${num(input.minYield)}%`;
    case "pvp":
      return `${num(input.bvps)} × ${num(input.targetPvp)}`;
    case "graham":
      return `√(22,5 × ${num(input.eps)} × ${num(input.bvps)})`;
    case "gordon":
      return `${num(input.dividends)} × ${input.growth === null ? "?" : numberFormat.format(1 + input.growth / 100)} ÷ (${num(input.requiredReturn)}% − ${num(input.growth)}%)`;
  }
}

/** Uma nota curta de leitura de cada método. */
function getNote(method: PriceCeilingMethod, input: PriceCeilingInput): string | null {
  if (method.id === "bazin") {
    const dividendYield = input.dividends !== null && input.price ? input.dividends / input.price : null;
    return dividendYield !== null && dividendYield > 0.1
      ? `Usa o que já foi pago. Yield de ${percentFormat.format(dividendYield * 100)}% pede conferir se houve pagamento extraordinário.`
      : "Usa o que já foi pago.";
  }
  if (method.id === "dyMonthly") return "Rendimento de um mês típico: se o fundo oscila, use a média, não o melhor mês.";
  if (method.id === "dyAnnual") return "Mesma conta do yield mensal em escala anual: usa o que já foi pago nos 12 meses.";
  if (method.id === "pvp") return "Mede desconto sobre o patrimônio, não retorno: P/VP baixo não quer dizer barato.";
  if (method.id === "graham") return "Pede lucro e patrimônio normais: perde o sentido com patrimônio muito pequeno.";
  return "Pede dividendos que crescem de forma estável. Sensível ao crescimento escolhido.";
}

interface MethodCardProps {
  method: PriceCeilingMethod;
  input: PriceCeilingInput;
  isLowest: boolean;
  /** Só há o que disputar com mais de um método. */
  canCompare: boolean;
  onToggleIgnored: (id: PriceCeilingMethodId) => void;
  sensitivity: GordonSensitivity[];
  children: ReactNode;
}

/** Um método: nome e valor, os campos, a conta montada e, no Gordon, o quanto o crescimento mexe no resultado. */
export function MethodCard({ method, input, isLowest, canCompare, onToggleIgnored, sensitivity, children }: MethodCardProps) {
  const { id, value, isIgnored } = method;
  const showCeiling = isLowest && canCompare;
  return (
    <fieldset
      className={cn(
        "flex min-w-0 flex-col gap-3.5 rounded-2xl bg-sunken p-5",
        showCeiling ? "border-2 border-good" : isIgnored ? "border border-dashed border-faint/60" : "border border-line",
      )}
    >
      <legend className="sr-only">{METHOD_NAMES[id]}</legend>
      <div className="flex items-baseline justify-between gap-2" aria-hidden>
        <p className={cn("flex items-center gap-2 text-[16px] font-semibold", isIgnored ? "text-muted" : "text-ink")}>
          {METHOD_NAMES[id]}
          {showCeiling && <span className="rounded-full bg-good px-2 py-0.5 text-[11px] font-bold text-on-ink">TETO</span>}
        </p>
        <p
          className={cn(
            "money text-[18px] font-bold",
            isIgnored ? "text-faint line-through" : showCeiling ? "text-good" : "text-ink",
          )}
        >
          {value === null ? "—" : formatCurrencyBRL(value)}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2.5">{children}</div>
      <p className="rounded-[10px] bg-surface px-3.5 py-3 text-[15px] font-medium text-muted">
        {value === null ? (
          method.missing
        ) : (
          <>
            {getCalculation(id, input)} = <strong className="font-bold text-ink">{formatCurrencyBRL(value)}</strong>
          </>
        )}
      </p>
      {method.margin !== null && method.upside !== null && (
        <p className="text-[13px] text-muted">
          <span className={cn("mr-1.5 rounded-full px-2.5 py-0.5 text-[12px] font-semibold", method.margin > 0 ? "bg-lime-soft text-good" : "bg-raised text-bad")}>
            {method.margin > 0
              ? `Margem de ${percentFormat.format(method.margin * 100)}%`
              : `Sem margem · ${percentFormat.format(Math.abs(method.margin) * 100)}% acima`}
          </span>
          {method.upside >= 0 ? "A cotação pode subir até aqui." : "A cotação teria de cair até aqui."}
        </p>
      )}
      {id === "gordon" && sensitivity.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-[12px] text-muted">Sensível ao crescimento:</span>
          <div className="grid grid-cols-3 gap-1.5 text-center text-[12px]">
            {sensitivity.map((row, index) => (
              <span key={row.growth} className={cn("rounded-lg px-1 py-1.5 text-muted", index === 1 ? "bg-slice-1/20" : "bg-surface")}>
                {numberFormat.format(row.growth)}% ·{" "}
                <strong className="font-semibold text-ink">{row.value === null ? "—" : formatCurrencyBRL(row.value)}</strong>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className="mt-auto flex items-start justify-between gap-3">
        <span className={cn("text-[12px] leading-relaxed", isIgnored ? "text-bad" : "text-muted")}>
          {isIgnored ? "Fora da conta: o valor aparece, mas não disputa o teto." : getNote(method, input)}
        </span>
        {canCompare && value !== null && (
          <button
            type="button"
            aria-pressed={isIgnored}
            onClick={() => onToggleIgnored(id)}
            className="min-h-11 flex-none rounded-[10px] border border-line px-3 text-[13px] font-medium text-muted transition-colors hover:bg-raised"
          >
            {isIgnored ? "Contar" : "Tirar da conta"}
          </button>
        )}
      </div>
    </fieldset>
  );
}
