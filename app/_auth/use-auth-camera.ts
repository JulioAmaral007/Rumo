import { useLayoutEffect, useMemo, useState, type RefObject } from "react";

import type { Bounds } from "@/lib/salary-map/geometry";

/** O plano do desenho: nas telas largas ele cobre a janela, como no design. */
const DESIGN = { width: 1384, height: 836 };
/** A paisagem é desenhada em passos deste tamanho, para não ser refeita a cada pixel de janela. */
const TERRAIN_STEP = 240;
/** Igual ao `min-[1100px]` da moldura: acima disto o card flutua sobre o mapa. */
const WIDE_QUERY = "(min-width: 1100px)";
const GAP = 20;
/** No celular, o card sobe esta altura sobre o pé do mapa. */
const CARD_OVERLAP = 64;
/** Folga entre a rota e as bordas da área livre: cabem a bandeira e os nomes. */
const PADDING = { wide: { x: 70, top: 70, bottom: 40 }, narrow: { x: 12, top: 14, bottom: 18 } };

export interface Area {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Frame {
  width: number;
  height: number;
  isWide: boolean;
  /** O pedaço do mapa que nada cobre, em pixels da tela. */
  free: Area;
}

export interface AuthCamera extends Frame {
  x: number;
  y: number;
  scale: number;
  /** O pedaço do mapa que a janela mostra, em pixels do mapa. */
  terrain: Bounds;
}

const snapDown = (value: number) => Math.floor(value / TERRAIN_STEP) * TERRAIN_STEP;
const snapUp = (value: number) => Math.ceil(value / TERRAIN_STEP) * TERRAIN_STEP;

/** Fica onde o design pôs, a não ser que a rota (de `min` a `max`) saia de entre `low` e `high`. */
function frameAxis(wanted: number, min: number, max: number, low: number, high: number): number {
  if (max - min >= high - low) return (low + high - min - max) / 2;
  return Math.min(high - max, Math.max(low - min, wanted));
}

/** Onde o mapa fica atrás do formulário e da faixa do pé. `null` até medir. */
export function useAuthCamera(
  mapRef: RefObject<HTMLElement | null>,
  cardRef: RefObject<HTMLElement | null>,
  promoRef: RefObject<HTMLElement | null>,
  route: Bounds | null
): AuthCamera | null {
  const [frame, setFrame] = useState<Frame | null>(null);

  useLayoutEffect(() => {
    const map = mapRef.current;
    const card = cardRef.current;
    const promo = promoRef.current;
    if (!map || !card || !promo) return;

    function measure() {
      if (!map || !card || !promo) return;
      const box = map.getBoundingClientRect();
      const { width, height } = box;
      const isWide = window.matchMedia(WIDE_QUERY).matches;
      const free = isWide
        ? {
            left: card.getBoundingClientRect().right - box.left + GAP,
            top: GAP,
            right: width - GAP,
            bottom: promo.getBoundingClientRect().top - box.top - GAP,
          }
        : { left: GAP, top: GAP, right: width - GAP, bottom: height - CARD_OVERLAP };
      setFrame({ width, height, isWide, free });
    }

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [map, card, promo]) observer.observe(element);
    return () => observer.disconnect();
  }, [mapRef, cardRef, promoRef]);

  return useMemo(() => {
    if (!frame || !route) return null;
    const { width, height, isWide, free } = frame;
    const padding = isWide ? PADDING.wide : PADDING.narrow;
    const [left, right] = [free.left + padding.x, free.right - padding.x];
    const [top, bottom] = [free.top + padding.top, free.bottom - padding.bottom];
    const scale = Math.min(
      Math.max(width / DESIGN.width, height / DESIGN.height),
      (right - left) / (route.maxX - route.minX),
      (bottom - top) / (route.maxY - route.minY)
    );
    const x = frameAxis((width - DESIGN.width * scale) / 2, route.minX * scale, route.maxX * scale, left, right);
    const y = frameAxis((height - DESIGN.height * scale) / 2, route.minY * scale, route.maxY * scale, top, bottom);
    return {
      ...frame,
      x,
      y,
      scale,
      terrain: {
        minX: snapDown(-x / scale),
        maxX: snapUp((width - x) / scale),
        minY: snapDown(-y / scale),
        maxY: snapUp((height - y) / scale),
      },
    };
  }, [frame, route]);
}
