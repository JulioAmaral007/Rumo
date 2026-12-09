import type { Asset } from "@/types/asset";

import { CLASS_INFO, describeAssetClass } from "./asset-format";

/** A etiqueta da classe ao lado do código do ativo: o nome curto no celular, o inteiro de `sm` em diante. */
export function ClassBadge({ asset }: { asset: Pick<Asset, "assetClass" | "internationalKind"> }) {
  return (
    <span className="rounded-full bg-lime-soft px-2.5 py-1 text-[12px] leading-none font-semibold text-good ring-1 ring-inset ring-lime-line">
      <span className="sm:hidden">{CLASS_INFO[asset.assetClass].short}</span>
      <span className="hidden sm:inline">{describeAssetClass(asset)}</span>
    </span>
  );
}
