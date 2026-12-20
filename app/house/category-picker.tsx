"use client";

import { cn } from "@/lib/utils";
import { PURCHASE_CATEGORIES } from "@/schemas/house.schema";
import type { PurchaseCategory } from "@/types/house";

import { CATEGORY_META } from "./category";

interface CategoryPickerProps {
  value: PurchaseCategory;
  onChange: (value: PurchaseCategory) => void;
  idPrefix: string;
  /** No card verde: ladrilhos com o ícone em cima; na janela, botões com o ícone ao lado. */
  isQuick?: boolean;
}

/** A categoria da compra. O ícone tem a cor da categoria (a mesma da fatura e da lista); o nome está sempre ao lado. */
export function CategoryPicker({ value, onChange, idPrefix, isQuick = false }: CategoryPickerProps) {
  const labelId = `${idPrefix}-category`;

  return (
    <div className="flex flex-col gap-1.5">
      <p id={labelId} className="eyebrow">
        Categoria
      </p>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        // Card: cinco numa linha a partir de 24rem; abaixo disso, três em cima e duas embaixo (grade de seis).
        // Janela: duas por linha, uma coluna para cada a partir de 28rem.
        className={cn("grid gap-1.5", isQuick ? "grid-cols-6 @sm:grid-cols-5" : "grid-cols-2 @md:grid-cols-5")}
      >
        {PURCHASE_CATEGORIES.map((key, index) => {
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
                "flex cursor-pointer items-center justify-center text-ink ring-inset transition-[background-color,box-shadow]",
                isQuick
                  ? cn(
                      "min-h-16 flex-col gap-1.5 rounded-[16px] px-1 py-2.5 text-[13px] font-medium",
                      index < 3 ? "col-span-2" : "col-span-3",
                      "@sm:col-span-1",
                      // Contorno lima em vez de fundo cheio: o ícone continua com a sua cor, e o único lima cheio
                      // do card é o botão de lançar.
                      isChosen ? "bg-lime/15 ring-2 ring-lime" : "bg-surface ring-1 ring-line hover:bg-raised"
                    )
                  : cn(
                      "min-h-11 gap-2 rounded-[14px] text-[14px] font-semibold",
                      // São cinco: na janela estreita a última ocupa a linha que sobraria pela metade.
                      key === "other" && "col-span-2 @md:col-span-1",
                      isChosen ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-1 ring-line hover:bg-raised"
                    )
              )}
            >
              <Icon className={cn("flex-none", isQuick ? "h-5 w-5" : "h-4 w-4", tone)} strokeWidth={1.8} aria-hidden />
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
