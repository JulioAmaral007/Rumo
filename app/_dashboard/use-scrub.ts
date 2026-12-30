"use client";

import { useState } from "react";

function columnAt(event: React.PointerEvent<Element>, count: number): number {
  const { left, width } = event.currentTarget.getBoundingClientRect();
  return Math.min(count - 1, Math.max(0, Math.floor(((event.clientX - left) / width) * count)));
}

/**
 * "Arrastar para ler": no celular o dedo passa pelo gráfico e os valores aparecem num painel fixo acima
 * dele (o dedo não tapa os números); no mouse, basta passar por cima. Os handlers vão no elemento que
 * cobre as colunas, junto da classe `touch-pan-y` (a rolagem vertical continua funcionando).
 */
export function useScrub(count: number) {
  const [rawIndex, setIndex] = useState<number | null>(null);
  const [isMouse, setIsMouse] = useState(false);
  // O período pode encolher enquanto um índice está guardado.
  const index = rawIndex !== null && rawIndex < count ? rawIndex : null;

  function follow(event: React.PointerEvent<Element>) {
    setIndex(columnAt(event, count));
    setIsMouse(event.pointerType === "mouse");
  }

  return {
    index,
    setIndex,
    /** O mouse está sobre o gráfico: nada é tapado por um dedo, e a leitura pode ficar ao lado do cursor. */
    isMouse: isMouse && index !== null,
    handlers: {
      onPointerDown: follow,
      onPointerMove: follow,
      // No toque, o último valor lido continua na tela depois de levantar o dedo.
      onPointerLeave: (event: React.PointerEvent) => {
        if (event.pointerType === "mouse") setIndex(null);
      },
    },
  };
}
