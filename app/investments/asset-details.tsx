"use client";

import { toast } from "sonner";

import { deleteAssetAction, restoreAssetAction } from "@/actions/asset.actions";
import * as assetService from "@/services/asset.service";
import type { Asset, AssetPosition } from "@/types/asset";

import { showRemovalToast } from "../_dashboard/removal-toast";
import { ManualPriceForm } from "./manual-price-form";
import { NewOperationForm } from "./new-operation-form";
import { OperationHistory } from "./operation-history";
import { PositionSummary } from "./position-summary";

interface AssetDetailsProps {
  asset: Asset;
  /** `null` num ativo já vendido por inteiro. */
  position: AssetPosition | null;
  /** Fecha o painel: sem isso, o "Desfazer" o reabriria sozinho. */
  onDelete: () => void;
}

/** O preço de hoje de um ativo sem posição (vendido por inteiro): o digitado e, sem ele, o da última operação. */
function getFallbackPrice(asset: Asset): number {
  return asset.manualPrice?.price ?? assetService.sortOperations(asset.operations).at(-1)?.price ?? 0;
}

/** O modal de um ativo: a posição, o histórico, o preço digitado e o formulário de compra e venda (com a exclusão). */
export function AssetDetails({ asset, position, onDelete }: AssetDetailsProps) {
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
      <OperationHistory asset={asset} />
      {/* Quando há cotação, o preço digitado não é usado: o campo só aparece se fizer diferença. */}
      {position && (position.priceSource !== "quote" || asset.manualPrice) && <ManualPriceForm asset={asset} />}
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
