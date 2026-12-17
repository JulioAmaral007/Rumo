import { Beef, CreditCard, Ellipsis, Fuel, ShoppingBasket, type LucideIcon } from "lucide-react";

import type { HouseSettings, PurchaseCategory } from "@/types/house";

/** Nome, cor e ícone de cada categoria do cartão. A cor nunca vai sozinha: o nome está sempre ao lado. */
export const CATEGORY_META: Record<PurchaseCategory, { label: string; plural: string; dot: string; icon: LucideIcon; tone: string }> = {
  market: { label: "Mercado", plural: "Mercado", dot: "bg-parcel", icon: ShoppingBasket, tone: "text-parcel" },
  meat: { label: "Carne", plural: "Carne", dot: "bg-meat", icon: Beef, tone: "text-meat" },
  fuel: { label: "Gasolina", plural: "Gasolina", dot: "bg-slice-5", icon: Fuel, tone: "text-slice-5" },
  installment: { label: "Parcela", plural: "Parcelas", dot: "bg-single", icon: CreditCard, tone: "text-single" },
  other: { label: "Outros", plural: "Outros", dot: "bg-slice-6", icon: Ellipsis, tone: "text-slice-6" },
};

/** A meta do mês da categoria; `null` nas que não têm (parcelas e outros). */
export function getCategoryGoal(goals: HouseSettings["goals"], category: PurchaseCategory): number | null {
  return category === "installment" || category === "other" ? null : goals[category];
}

/** As cores das duas pessoas em toda a casa, na ordem de `settings.people`: Thais rosa, Julio verde (pedido do dono). */
export const PERSON_COLORS = ["bg-partner", "bg-lime"] as const;
