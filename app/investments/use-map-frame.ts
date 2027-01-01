import { useEffect, useState, type RefObject } from "react";

import type { Rect } from "@/lib/scenery/geometry";

/** As medidas do mapa na tela, contadas do canto do fundo. */
export interface MapFrame {
  width: number;
  height: number;
  /** A parte livre de cards, onde as ilhas têm que caber. */
  sea: Rect;
  /** O que está por cima do mapa: o mês, os aportes a experimentar, o card do aporte e os números. */
  heading: Rect;
  picker: Rect;
  panel: Rect;
  stats: Rect;
}

interface MapFrameRefs {
  backdropRef: RefObject<HTMLElement | null>;
  seaRef: RefObject<HTMLElement | null>;
  headingRef: RefObject<HTMLElement | null>;
  pickerRef: RefObject<HTMLElement | null>;
  panelRef: RefObject<HTMLElement | null>;
  statsRef: RefObject<HTMLElement | null>;
}

/** Refaz as medidas quando a janela ou o mar livre mudam de tamanho. `null` até a primeira. */
export function useMapFrame(refs: MapFrameRefs): MapFrame | null {
  const { backdropRef, seaRef, headingRef, pickerRef, panelRef, statsRef } = refs;
  const [frame, setFrame] = useState<MapFrame | null>(null);

  useEffect(() => {
    const backdrop = backdropRef.current;
    const sea = seaRef.current;
    if (!backdrop || !sea) return;

    function measure() {
      if (!backdrop || !sea) return;
      const origin = backdrop.getBoundingClientRect();
      const rectOf = (element: HTMLElement | null): Rect => {
        const rect = element?.getBoundingClientRect();
        return rect
          ? {
              x: Math.round(rect.x - origin.x),
              y: Math.round(rect.y - origin.y),
              width: Math.round(rect.width),
              height: Math.round(rect.height),
            }
          : { x: 0, y: 0, width: 0, height: 0 };
      };
      setFrame({
        width: Math.round(origin.width),
        height: Math.round(origin.height),
        sea: rectOf(sea),
        heading: rectOf(headingRef.current),
        picker: rectOf(pickerRef.current),
        panel: rectOf(panelRef.current),
        stats: rectOf(statsRef.current),
      });
    }

    // Só o mar livre e a largura contam: um card que cresce ao trocar de ilha não pode mudar as ilhas de lugar.
    let last = "";
    const observer = new ResizeObserver(() => {
      const size = `${backdrop.clientWidth}|${sea.clientWidth}|${sea.clientHeight}`;
      if (size === last) return;
      last = size;
      measure();
    });
    observer.observe(backdrop);
    observer.observe(sea);
    return () => observer.disconnect();
  }, [backdropRef, seaRef, headingRef, pickerRef, panelRef, statsRef]);

  return frame;
}
