"use client";

import { cn } from "@/lib/utils";
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import type { PurchaseCategory } from "@/types/house";

import { CATEGORY_META } from "./category";

interface CategoryPickerProps {
  value: PurchaseCategory;
  onChange: (value: PurchaseCategory) => void;
  idPrefix: string;
  /** No card lima: só o nome, contornado, e a escolhida cheia; na janela, botões com o ícone colorido ao lado. */
  isQuick?: boolean;
}

/** A categoria da compra. Na janela o ícone tem a cor da categoria (a mesma da fatura e da lista), com o nome ao lado. */
export function CategoryPicker({ value, onChange, idPrefix, isQuick = false }: CategoryPickerProps) {
  const labelId = `${idPrefix}-category`;

  return (
    <div className="flex flex-col gap-1.5">
      <p id={labelId} className={cn("eyebrow", isQuick && "lg:@max-[20rem]:sr-only")}>
        Categoria
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        // Card: três por linha, e "Outros" fecha a segunda. Janela: uma coluna para cada a partir de 28rem.
        className={cn("grid", isQuick ? "grid-cols-3 gap-1.5" : "grid-cols-2 gap-1.5 @md:grid-cols-5")}
      >
        {PURCHASE_CATEGORIES.map((key) => {
          const { label, icon: Icon, tone } = CATEGORY_META[key];
          const isChosen = value === key;
          return (
            <button
              key={key}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => onChange(key)}
              className={cn(
                "flex cursor-pointer items-center justify-center rounded-[14px] font-semibold ring-inset transition-[background-color,box-shadow]",
                // São cinco: a última ocupa o espaço que sobraria na linha.
                key === "other" && (isQuick ? "col-span-2" : "col-span-2 @md:col-span-1"),
                isQuick
                  ? cn("min-h-11 px-2 text-[14px] ring-[1.5px] ring-ink", isChosen ? "bg-ink text-on-ink" : "text-ink hover:bg-raised")
                  : cn("min-h-11 gap-2 text-[13px] text-ink", isChosen ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-1 ring-line hover:bg-raised")
              )}
            >
              {!isQuick && <Icon className={cn("h-4 w-4 flex-none", tone)} strokeWidth={1.8} aria-hidden />}
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
