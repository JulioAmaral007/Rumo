import { useLayoutEffect, useMemo, useState, type RefObject } from "react";

import type { Bounds, Point } from "@/lib/salary-map/geometry";

import { BACKDROP_RISE } from "./board-layout";
import type { Box } from "./map-labels";

/** Em tela larga, o ponto do mapa (x) que fica no meio da página: põe a rota no espaço livre à direita do cartão lima. */
const WIDE_CENTER = 660;
/** Em tela larga, o espaço do card da chegada no pé da seção e a folga da bandeira no alto da rota. */
const WIDE_BOTTOM = 200;
const WIDE_TOP = 60;
/** Os marcadores aparecem até um pouco além da janela livre, onde já começam os vãos entre os cards. */
const VIEW_MARGIN = 10;
/** Onde a seta fica na janela do mapa do celular e do tablet: um pouco abaixo do meio. */
const FOCUS = 0.54;
/** Folga entre a rota e as bordas da janela livre: em cima cabe a bandeira da chegada. */
const VIEW_PADDING = { x: 56, top: 60, bottom: 28 };
/** A paisagem é desenhada em passos deste tamanho, para não ser refeita a cada pixel de janela. */
const TERRAIN_STEP = 240;

interface Frame {
  windowWidth: number;
  sectionHeight: number;
  /** A janela livre do mapa, acima dos cards; `null` em tela larga, onde eles flutuam sobre ele. */
  view: { top: number; height: number } | null;
  /** Os cards que flutuam sobre o mapa, em relação ao meio e ao alto da seção. */
  cards: Box[];
}

/** Marca um card que flutua sobre o mapa: os nomes das paradas desviam dele. */
export const MAP_CARD = { "data-map-card": "" } as const;

export interface MapCamera {
  /** O canto do desenho em relação ao meio e ao alto da seção. */
  x: number;
  y: number;
  isWide: boolean;
  /** O pedaço do mapa que o fundo cobre. */
  terrain: Bounds;
  /** O que está à vista entre os cards, em pixels do mapa. */
  visible: { left: number; right: number; top: number; bottom: number };
  /** O recorte dos marcadores no celular e no tablet, para não escaparem por trás dos cards. */
  clipPath: string | undefined;
  /** Os cards por cima, em pixels do mapa. */
  cards: Box[];
}

const isSameFrame = (a: Frame | null, b: Frame) => JSON.stringify(a) === JSON.stringify(b);

const snapDown = (value: number) => Math.floor(value / TERRAIN_STEP) * TERRAIN_STEP;
const snapUp = (value: number) => Math.ceil(value / TERRAIN_STEP) * TERRAIN_STEP;

/**
 * O deslocamento de um eixo que põe a rota (de `min` a `max`) entre `low` e `high`: no meio se ela couber inteira; se
 * não, onde se pediu, sem deixar espaço vazio além das pontas dela.
 */
function frameAxis(wanted: number, min: number, max: number, low: number, high: number): number {
  if (max - min <= high - low) return (low + high - min - max) / 2;
  return Math.min(low - min, Math.max(high - max, wanted));
}

/**
 * Onde o mapa fica atrás dos cards. Em tela larga a rota inteira aparece; no celular e no tablet a câmera segue
 * `focus` (a seta) dentro da janela livre. `null` até medir.
 */
export function useMapCamera(
  sectionRef: RefObject<HTMLElement | null>,
  viewRef: RefObject<HTMLElement | null>,
  [focusX, focusY]: Point,
  route: Bounds
): MapCamera | null {
  const [frame, setFrame] = useState<Frame | null>(null);

  useLayoutEffect(() => {
    const section = sectionRef.current;
    const view = viewRef.current;
    if (!section || !view) return;
    const cards = [...section.querySelectorAll<HTMLElement>("[data-map-card]")];

    function measure() {
      if (!section || !view) return;
      const next: Frame = {
        windowWidth: document.documentElement.clientWidth,
        sectionHeight: section.offsetHeight,
        view: view.offsetHeight > 0 ? { top: view.offsetTop, height: view.offsetHeight } : null,
        cards: cards.map(({ offsetLeft, offsetTop, offsetWidth, offsetHeight }) => ({
          x: offsetLeft - section.offsetWidth / 2,
          y: offsetTop,
          width: offsetWidth,
          height: offsetHeight,
        })),
      };
      setFrame((current) => (isSameFrame(current, next) ? current : next));
    }

    measure();
    const observer = new ResizeObserver(measure);
    for (const element of [section, view, ...cards]) observer.observe(element);
    return () => observer.disconnect();
  }, [sectionRef, viewRef]);

  return useMemo(() => {
    if (!frame) return null;
    const { windowWidth, sectionHeight, view, cards } = frame;
    const half = windowWidth / 2 - VIEW_PADDING.x;
    const x = view ? frameAxis(-focusX, route.minX, route.maxX, -half, half) : -WIDE_CENTER;
    const y = view
      ? frameAxis(
          view.top + view.height * FOCUS - focusY,
          route.minY,
          route.maxY,
          view.top + VIEW_PADDING.top,
          view.top + view.height - VIEW_PADDING.bottom
        )
      : // Numa janela baixa o mapa sobe, para a rota não ficar atrás da chegada.
        Math.max(Math.min(0, sectionHeight - WIDE_BOTTOM - route.maxY), Math.min(0, WIDE_TOP - route.minY));
    return {
      x,
      y,
      isWide: view === null,
      terrain: {
        minX: snapDown(-windowWidth / 2 - x),
        maxX: snapUp(windowWidth / 2 - x),
        minY: snapDown(-BACKDROP_RISE - y),
        maxY: snapUp(sectionHeight - y),
      },
      visible: {
        left: -windowWidth / 2 - x,
        right: windowWidth / 2 - x,
        top: (view?.top ?? 0) - y,
        bottom: (view ? view.top + view.height : sectionHeight) - y,
      },
      clipPath: view
        ? `inset(${view.top - VIEW_MARGIN}px 0 ${sectionHeight - view.top - view.height - VIEW_MARGIN}px 0)`
        : undefined,
      cards: cards.map((card) => ({ ...card, x: card.x - x, y: card.y - y })),
    };
  }, [frame, focusX, focusY, route]);
}
