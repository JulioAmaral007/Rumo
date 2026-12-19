import { Beef, Carrot, Ellipsis, Milk, SprayCan, Wheat, Wine, type LucideIcon } from "lucide-react";

import type { ProductGroup } from "@/services/product-group.service";

/**
 * A cor e o ícone de cada tipo de produto das notas. A cor nunca vai sozinha: o nome e o valor estão sempre ao lado.
 * As classes por extenso: o Tailwind não enxerga um nome montado na hora.
 */
export const PRODUCT_GROUP_META: Record<ProductGroup, { fill: string; icon: LucideIcon }> = {
  meat: { fill: "bg-slice-1", icon: Beef },
  dairy: { fill: "bg-slice-2", icon: Milk },
  produce: { fill: "bg-slice-3", icon: Carrot },
  pantry: { fill: "bg-slice-4", icon: Wheat },
  drinks: { fill: "bg-slice-6", icon: Wine },
  cleaning: { fill: "bg-slice-5", icon: SprayCan },
  other: { fill: "bg-slice-rest", icon: Ellipsis },
};
