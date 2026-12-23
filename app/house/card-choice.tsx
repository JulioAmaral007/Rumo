"use client";

import type { CardHolder } from "@/lib/house-card";
import { cn } from "@/lib/utils";
import type { House } from "@/types/house";

import { PERSON_COLORS } from "./category";

interface CardChoiceProps {
  people: House["settings"]["people"];
  value: CardHolder | null;
  onChange: (value: CardHolder | null) => void;
  /** Prefixo do id do rótulo: mais de uma escolha pode estar na tela. */
  idPrefix: string;
  /** Mostra a frase que explica o que a escolha faz. */
  hasHint?: boolean;
  /** No card lima: contornadas, e a escolhida cheia, como as categorias. */
  isOnLime?: boolean;
}

/**
 * De quem é o cartão da compra nova: a mesma cor do check da lista de compras (Thais rosa, Julio verde). Opcional:
 * sem escolha o check fica vazio, e um toque de novo na escolhida desfaz.
 */
export function CardChoice({ people, value, onChange, idPrefix, hasHint = false, isOnLime = false }: CardChoiceProps) {
  const labelId = `${idPrefix}-card-choice`;
  return (
    <div className="flex flex-col gap-1.5">
      <p id={labelId} className="eyebrow">
        De quem é o cartão?
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-2 gap-1.5">
        {people.map((name, index) => {
          const holder: CardHolder = index === 0 ? 0 : 1;
          const isChosen = value === holder;
          return (
            <button
              key={holder}
              type="button"
              role="radio"
              aria-checked={isChosen}
              onClick={() => onChange(isChosen ? null : holder)}
              className={cn(
                "flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-[14px] px-3 text-[13px] font-medium ring-inset transition-[background-color,box-shadow]",
                isOnLime
                  ? cn("font-semibold ring-[1.5px] ring-ink", isChosen ? "bg-ink text-on-ink" : "text-ink hover:bg-raised")
                  : cn("text-ink", isChosen ? "bg-lime-soft ring-2 ring-ink" : "bg-surface ring-1 ring-line hover:bg-raised")
              )}
            >
              {/* O contorno separa o ponto verde do fundo lima. */}
              <span aria-hidden className={cn("h-3 w-3 flex-none rounded-full ring-1", isOnLime && isChosen ? "ring-on-ink" : "ring-ink/45", PERSON_COLORS[holder])} />
              {name}
            </button>
          );
        })}
      </div>
      {hasHint && (
        <p className="text-[12px] text-muted">
          {value === null ? "Sem escolher, o check fica vazio e dá para marcar depois na lista." : "A compra já entra conferida, com a cor desse cartão."}
        </p>
      )}
    </div>
  );
}
