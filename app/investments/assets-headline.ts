/** As palavras do título da tabela de ativos, a partir do que o resultado tem de mais importante. */
import { formatCurrencyBRL } from "@/lib/utils";
import type { AssetResultInsight } from "@/types/portfolio-analysis";

import { spellCount } from "./asset-format";

function describeTitle({ direction, dominant }: AssetResultInsight): string {
  if (direction === "even") return "Seus ativos";
  const isDown = direction === "down";
  if (!dominant) return `Seus ativos estão ${isDown ? "abaixo" : "acima"} do que você pagou`;
  const who = dominant.assetClass === "fii" ? "um fundo só" : "um ativo só";
  return `Mais da metade ${isDown ? "da queda" : "do ganho"} vem de ${who}`;
}

/** "O TRXF11 perdeu R$ 188,80 dos R$ 347,78." */
function describeDominant({ direction, dominant, total }: AssetResultInsight): string | null {
  if (!dominant) return null;
  const amount = formatCurrencyBRL(Math.abs(dominant.gain));
  const whole = formatCurrencyBRL(Math.abs(total));
  return `O ${dominant.ticker} ${direction === "down" ? "perdeu" : "ganhou"} ${amount} dos ${whole}.`;
}

/** "Dos oito ativos, só o Tesouro está acima do que você pagou." */
function describeSides(insight: AssetResultInsight): string {
  const { direction, priced, above, below, onlyAbove, onlyBelow } = insight;
  // Numa carteira em queda interessa quem está acima; em alta, quem está abaixo.
  const side = direction === "up" ? "abaixo" : "acima";
  const count = direction === "up" ? below : above;
  const only = direction === "up" ? onlyBelow : onlyAbove;
  if (priced === 1) return "";
  if (count === 0) return `Nenhum dos ${spellCount(priced)} ativos está ${side} do que você pagou.`;
  if (only) {
    const name = only.assetClass === "treasury" ? "Tesouro" : only.ticker;
    return `Dos ${spellCount(priced)} ativos, só o ${name} está ${side} do que você pagou.`;
  }
  return `Dos ${spellCount(priced)} ativos, ${spellCount(count)} estão ${side} do que você pagou.`;
}

export function describeAssetResult(insight: AssetResultInsight): { title: string; text: string } {
  if (insight.priced === 0) {
    return { title: "Seus ativos", text: "Sem preço atual, ainda não há resultado para mostrar." };
  }
  return {
    title: describeTitle(insight),
    text: [describeDominant(insight), describeSides(insight)].filter(Boolean).join(" "),
  };
}
