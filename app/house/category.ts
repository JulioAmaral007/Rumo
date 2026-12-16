import type { PurchaseCategory } from "@/types/house";

/** Nome e cor de cada categoria do cartão. A cor nunca vai sozinha: o nome está sempre ao lado. */
export const CATEGORY_META: Record<PurchaseCategory, { label: string; plural: string; dot: string }> = {
  market: { label: "Mercado", plural: "Mercado", dot: "bg-parcel" },
  meat: { label: "Carne", plural: "Carne", dot: "bg-meat" },
  fuel: { label: "Gasolina", plural: "Gasolina", dot: "bg-slice-5" },
  installment: { label: "Parcela", plural: "Parcelas", dot: "bg-single" },
};

/** As cores das duas pessoas em toda a casa, na ordem de `settings.people`: Thais rosa, Julio verde (pedido do dono). */
export const PERSON_COLORS = ["bg-partner", "bg-lime"] as const;
