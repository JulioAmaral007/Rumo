import { useEffect, useState, type RefObject } from "react";

import type { MapFrame } from "@/lib/workout/park/view";

interface MapFrameRefs {
  /** O fundo inteiro, de uma borda à outra da janela. */
  backdropRef: RefObject<HTMLElement | null>;
  /** A parte livre de cards, onde o percurso tem que caber. */
  windowRef: RefObject<HTMLElement | null>;
  /** O mês, no canto: ele e a marca acima ficam sobre o gramado, sem árvores. */
  headingRef: RefObject<HTMLElement | null>;
}

/** A folga em volta do mês e da marca. */
const HEADING_MARGIN = 28;

function measure(backdrop: HTMLElement, area: HTMLElement, heading: HTMLElement): MapFrame {
  const origin = backdrop.getBoundingClientRect();
  const window = area.getBoundingClientRect();
  const title = heading.getBoundingClientRect();
  return {
    width: origin.width,
    height: origin.height,
    window: {
      left: window.left - origin.left,
      right: window.right - origin.left,
      top: window.top - origin.top,
      bottom: window.bottom - origin.top,
    },
    heading: {
      left: title.left - origin.left - HEADING_MARGIN,
      right: title.right - origin.left + HEADING_MARGIN,
      top: 0,
      bottom: title.bottom - origin.top + HEADING_MARGIN / 2,
    },
  };
}

/** As medidas do mapa na tela, refeitas quando a janela ou um card muda de tamanho. `null` até a primeira medida. */
export function useMapFrame({ backdropRef, windowRef, headingRef }: MapFrameRefs): MapFrame | null {
  const [frame, setFrame] = useState<MapFrame | null>(null);

  useEffect(() => {
    const [backdrop, area, heading] = [backdropRef.current, windowRef.current, headingRef.current];
    if (!backdrop || !area || !heading) return;
    // O observador avisa logo ao começar, antes da pintura.
    const observer = new ResizeObserver(() => setFrame(measure(backdrop, area, heading)));
    for (const element of [backdrop, area, heading]) observer.observe(element);
    return () => observer.disconnect();
  }, [backdropRef, windowRef, headingRef]);

  return frame;
}
