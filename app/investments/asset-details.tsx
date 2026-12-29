"use client";

import { toast } from "sonner";

import { deleteAssetAction, restoreAssetAction } from "@/actions/asset.actions";
import * as assetService from "@/services/asset.service";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { Asset, AssetPosition } from "@/types/asset";
import type { ResultTotal } from "@/types/portfolio-analysis";

import { showRemovalToast } from "../_dashboard/removal-toast";
import { formatChange, formatSigned } from "./asset-format";
import { ManualPriceForm } from "./manual-price-form";
import { NewOperationForm } from "./new-operation-form";
import { OperationHistory } from "./operation-history";
import { PositionSummary } from "./position-summary";

interface AssetDetailsProps {
  asset: Asset;
  /** `null` num ativo já vendido por inteiro. */
  position: AssetPosition | null;
  /** `null` enquanto os proventos não chegam. */
  result: ResultTotal | null;
  /** Fecha o painel: sem isso, o "Desfazer" o reabriria sozinho. */
  onDelete: () => void;
}

/** O preço de hoje de um ativo sem posição (vendido por inteiro): o digitado e, sem ele, o da última operação. */
function getFallbackPrice(asset: Asset): number {
  return asset.manualPrice?.price ?? assetService.sortOperations(asset.operations).at(-1)?.price ?? 0;
}

/** De onde vem o resultado desde a primeira compra: o preço (com as vendas) e os proventos. */
function ResultSentence({ result }: { result: ResultTotal }) {
  const { capitalGain, dividends, total, share } = result;
  return (
    <p className="money text-[14px] text-muted">
      Desde a primeira compra:{" "}
      <strong className={cn("font-semibold", total < 0 ? "text-bad" : "text-good")}>
        {formatSigned(total)} ({formatChange(share)})
      </strong>
      , com {formatSigned(capitalGain)} no preço, contando as vendas, e {formatCurrencyBRL(dividends)} em proventos.
    </p>
  );
}

/** O modal de um ativo: a posição, o histórico, o preço digitado e o formulário de compra e venda (com a exclusão). */
export function AssetDetails({ asset, position, result, onDelete }: AssetDetailsProps) {
  async function handleDelete() {
    const deleting = deleteAssetAction(asset.id);
    onDelete();
    const result = await deleting;
    // Por aviso: a linha, e este painel com ela, saem da tela antes de o banco responder.
    if (!result.removed) {
      toast.error(result.error);
      return;
    }
    showRemovalToast(`“${asset.ticker}” excluído.`, result.removed, restoreAssetAction);
  }

  return (
    <div className="flex flex-col gap-5">
      {position ? (
        <PositionSummary position={position} />
      ) : (
        <p className="rounded-[20px] bg-sunken p-4 text-[12.5px] text-muted">
          Vendido por inteiro: não conta mais na carteira. Os proventos de quando você o tinha continuam.
        </p>
      )}
      {result && <ResultSentence result={result} />}
      <OperationHistory asset={asset} />
      {/* Quando há cotação, o preço digitado não é usado: o campo só aparece se fizer diferença. */}
      {position && position.priceSource !== "quote" && <ManualPriceForm asset={asset} />}
      <NewOperationForm
        asset={asset}
        currentPrice={position?.price ?? getFallbackPrice(asset)}
        hasMarketPrice={position !== null && position.priceSource !== "cost"}
        // Fechar o modal e excluir o ativo fecham o painel do mesmo jeito: só a exclusão avisa com "Desfazer".
        onClose={onDelete}
        onDeleteAsset={() => void handleDelete()}
      />
    </div>
  );
}
