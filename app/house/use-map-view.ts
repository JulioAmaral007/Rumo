import { useEffect, useMemo, useState, type RefObject } from "react";

import type { Point, Rect } from "@/lib/house-map/geometry";

/** Abaixo desta largura livre não cabem todos os nomes: só o da categoria escolhida aparece. */
const ALL_LABELS_WIDTH = 540;
/** Espaço dos lados das ruas dentro da área livre: com os nomes (no máximo a largura de um) e sem eles. */
const LABEL_PADDING_SHARE = 0.16;
const MAX_LABEL_PADDING = 150;
const PIN_PADDING = 34;
const VERTICAL_PADDING = 40;
const MIN_SCALE = 0.42;
const MAX_SCALE = 1.3;
/** A cidade é desenhada em passos deste tamanho, para não refazê-la a cada pixel de janela. */
const CITY_STEP = 200;

export interface MapView {
  /** A área livre, sem cards por cima, em pixels da seção. */
  free: Rect;
  /** O canto do fundo em relação à seção (ele começa acima dela, atrás do cabeçalho). */
  layerOrigin: Point;
  scale: number;
  /** Ponto do mapa → pixel da seção. */
  toScreen: (point: Point) => Point;
  /** O pedaço do mapa que o fundo cobre. */
  city: Rect;
  showsAllLabels: boolean;
}

interface Frame {
  free: Rect;
  layer: Rect;
}

function measure(section: HTMLElement, free: HTMLElement, layer: HTMLElement): Frame {
  const origin = section.getBoundingClientRect();
  const toRect = (element: HTMLElement): Rect => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return { x: left - origin.left, y: top - origin.top, width, height };
  };
  return { free: toRect(free), layer: toRect(layer) };
}

function snapOut(rect: Rect): Rect {
  const x = Math.floor(rect.x / CITY_STEP) * CITY_STEP;
  const y = Math.floor(rect.y / CITY_STEP) * CITY_STEP;
  return {
    x,
    y,
    width: Math.ceil((rect.x + rect.width - x) / CITY_STEP) * CITY_STEP,
    height: Math.ceil((rect.y + rect.height - y) / CITY_STEP) * CITY_STEP,
  };
}

interface MapViewRefs {
  sectionRef: RefObject<HTMLElement | null>;
  freeRef: RefObject<HTMLElement | null>;
  layerRef: RefObject<HTMLElement | null>;
}

/** Encaixa as ruas (`bounds`) na área livre entre os cards; o resto do mapa segue até as bordas. `null` até medir. */
export function useMapView({ sectionRef, freeRef, layerRef }: MapViewRefs, bounds: Rect): MapView | null {
  const [frame, setFrame] = useState<Frame | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const free = freeRef.current;
    const layer = layerRef.current;
    if (!section || !free || !layer) return;
    // O observador avisa logo ao começar, antes da pintura, e de novo quando a janela ou os cards mudam de tamanho.
    const observer = new ResizeObserver(() => setFrame(measure(section, free, layer)));
    for (const element of [section, free, layer]) observer.observe(element);
    return () => observer.disconnect();
  }, [sectionRef, freeRef, layerRef]);

  return useMemo(() => {
    if (!frame) return null;
    const { free, layer } = frame;
    const showsAllLabels = free.width >= ALL_LABELS_WIDTH;
    const sidePadding = showsAllLabels ? Math.min(MAX_LABEL_PADDING, free.width * LABEL_PADDING_SHARE) : PIN_PADDING;
    const fit = Math.min((free.width - 2 * sidePadding) / bounds.width, (free.height - 2 * VERTICAL_PADDING) / bounds.height);
    const scale = Math.min(MAX_SCALE, Math.max(MIN_SCALE, fit));
    const left = free.x + free.width / 2 - (bounds.x + bounds.width / 2) * scale;
    const top = free.y + free.height / 2 - (bounds.y + bounds.height / 2) * scale;
    return {
      free,
      layerOrigin: [layer.x, layer.y],
      scale,
      toScreen: ([x, y]) => [x * scale + left, y * scale + top],
      city: snapOut({
        x: (layer.x - left) / scale,
        y: (layer.y - top) / scale,
        width: layer.width / scale,
        height: layer.height / scale,
      }),
      showsAllLabels,
    };
  }, [frame, bounds]);
}
