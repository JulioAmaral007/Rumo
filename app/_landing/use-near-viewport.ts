"use client";

import { useEffect, useRef, useState, type RefObject } from "react";

/** Quanto antes de aparecer o mapa começa a ser desenhado. */
const MARGIN = "700px 0px";

/** Avisa, uma vez só, que o elemento está chegando à tela: os mapas de baixo só são calculados aí. */
export function useNearViewport<T extends Element>(): [ref: RefObject<T | null>, isNear: boolean] {
  const ref = useRef<T>(null);
  const [isNear, setIsNear] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || isNear) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setIsNear(true);
      },
      { rootMargin: MARGIN }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [isNear]);

  return [ref, isNear];
}
