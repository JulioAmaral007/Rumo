"use client";

import { Sheet } from "@/components/ui/sheet";
import type { AssetSummary } from "@/types/asset";

import { ClassBadge } from "./class-badge";
import { AssetDetails } from "./lazy-forms";

interface AssetSheetProps {
  assetId: string;
  summary: AssetSummary;
  onClose: () => void;
}

/** O painel de um ativo, aberto pelo mapa do patrimônio ou pela tabela. */
export function AssetSheet({ assetId, summary, onClose }: AssetSheetProps) {
  // O painel acompanha o que é gravado: o ativo é procurado de novo a cada desenho.
  const position = summary.groups.flatMap((group) => group.positions).find((item) => item.asset.id === assetId) ?? null;
  const asset = position?.asset ?? summary.closed.find((item) => item.id === assetId);
  if (!asset) return null;

  return (
    <Sheet
      variant="modal"
      size="lg"
      title={asset.ticker}
      subtitle={position?.quote?.name ?? undefined}
      subtitleOnPhone
      badge={<ClassBadge asset={asset} />}
      onClose={onClose}
    >
      <AssetDetails key={asset.id} asset={asset} position={position} onDelete={onClose} />
    </Sheet>
  );
}
