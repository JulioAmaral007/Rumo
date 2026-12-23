import { ArrowRight } from "lucide-react";

import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { AssetClass, OperationPreview as OperationPreviewData } from "@/types/asset";

import { formatChange, formatSigned, formatUnits } from "./asset-format";
import type { OperationType } from "./operation-type-picker";

interface OperationPreviewProps {
  type: OperationType;
  assetClass: AssetClass;
  preview: OperationPreviewData | null;
  /** Falso quando o preço atual é só o preço médio: não há resultado a comparar. */
  hasMarketPrice: boolean;
}

/** "O ganho segue em +R$ 10,00, mas vai de +5,0% para +2,5%." — o que muda no resultado com a operação. */
function describeResult(preview: OperationPreviewData): string {
  const { gainBefore, gainAfter, gainShareBefore, gainShareAfter } = preview;
  const subject = gainAfter < 0 ? "A perda" : "O ganho";
  if (Math.abs(gainAfter - gainBefore) < 0.005) {
    return `${subject} segue em ${formatSigned(gainAfter)}, mas vai de ${formatChange(gainShareBefore)} para ${formatChange(gainShareAfter)}.`;
  }
  return `O resultado passa de ${formatSigned(gainBefore)} (${formatChange(gainShareBefore)}) para ${formatSigned(gainAfter)} (${formatChange(gainShareAfter)}).`;
}

/**
 * O que a compra ou venda digitada faz na posição: o preço médio (compra) ou o que sobra (venda), com o antes
 * riscado e o depois grande. No celular é uma linha só.
 */
export function OperationPreview({ type, assetClass, preview, hasMarketPrice }: OperationPreviewProps) {
  const isBuy = type === "buy";

  if (!preview) {
    return (
      <section aria-label="Efeito na posição" className="rounded-[20px] bg-lime-soft p-4 ring-1 ring-inset ring-lime-line sm:p-5">
        <p className="text-[12.5px] text-muted">
          Digite a quantidade e o preço para ver o que {isBuy ? "esta compra" : "esta venda"} muda na posição.
        </p>
      </section>
    );
  }

  const { quantityBefore, quantityAfter, averageBefore, averageAfter, investedAfter, total, realized, isValid } = preview;
  const hasBefore = quantityBefore > 0;

  if (!isValid) {
    return (
      <section aria-label="Efeito na posição" className="rounded-[20px] bg-bad/10 p-4 ring-1 ring-inset ring-bad/30 sm:p-5">
        <p role="alert" className="text-[12.5px] font-medium text-bad">
          Esta venda passa do que você tinha na data escolhida. Confira a quantidade e a data.
        </p>
      </section>
    );
  }

  return (
    <section aria-label="Efeito na posição" className="rounded-[20px] bg-lime-soft p-4 ring-1 ring-inset ring-lime-line sm:p-5">
      {/* Celular: uma linha. */}
      <p className="flex items-baseline justify-between gap-3 text-[13px] text-muted sm:hidden" aria-live="polite">
        <span>{isBuy ? "Preço médio vai a" : "Você fica com"}</span>
        <span className="money text-[15px] font-semibold text-ink">
          {isBuy ? formatCurrencyBRL(averageAfter) : formatUnits(assetClass, quantityAfter)}
          <span className="ml-1.5 text-[12.5px] font-medium text-muted">
            · {isBuy ? formatUnits(assetClass, quantityAfter) : formatSigned(realized)}
          </span>
        </span>
      </p>

      <div className="hidden flex-col gap-3 sm:flex">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <p className="eyebrow text-muted">{isBuy ? "Preço médio depois da compra" : "Posição depois da venda"}</p>
          <p className="text-[12.5px] text-muted">
            {isBuy ? "Total" : "Você recebe"}: <strong className="money font-semibold text-ink">{formatCurrencyBRL(total)}</strong>
          </p>
        </div>

        <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5" aria-live="polite">
          {hasBefore && (
            <>
              <span className="money text-[14px] text-muted line-through">
                {isBuy ? formatCurrencyBRL(averageBefore) : formatUnits(assetClass, quantityBefore)}
              </span>
              <ArrowRight className="h-4 w-4 flex-none text-muted" aria-hidden />
            </>
          )}
          <span className="money display text-[23px] text-ink">
            {isBuy ? formatCurrencyBRL(averageAfter) : formatUnits(assetClass, quantityAfter)}
          </span>
          <span
            className={cn(
              "money rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
              isBuy || realized >= 0 ? "bg-lime text-on-lime" : "bg-bad/15 text-bad"
            )}
          >
            {isBuy ? formatUnits(assetClass, quantityAfter) : `Resultado ${formatSigned(realized)}`}
          </span>
        </p>

        <p className="text-[12.5px] text-muted">
          {isBuy ? (
            <>
              Investido vai a {formatCurrencyBRL(investedAfter)}.{hasMarketPrice && hasBefore && ` ${describeResult(preview)}`}
            </>
          ) : (
            <>
              O preço médio segue em {formatCurrencyBRL(averageBefore)}.
              {quantityAfter === 0 && " Vender tudo tira o ativo da carteira (o histórico e os proventos ficam)."}
            </>
          )}
        </p>
      </div>
    </section>
  );
}
