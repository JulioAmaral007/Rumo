"use client";

import { useEffect, useRef, useState } from "react";

const DURATION_MS = 550;

function easeOutCubic(progress: number): number {
  return 1 - Math.pow(1 - progress, 3);
}

/**
 * Acompanha `target` devagar: ao mudar, o número corre do valor que estava na tela até o novo,
 * em vez de saltar. Na primeira exibição não anima. Com "reduzir movimento" ligado, vai direto.
 * Com `enabled` falso (leituras que seguem o dedo), é sempre o valor de agora.
 */
export function useTweenedNumber(target: number, enabled = true): number {
  const [value, setValue] = useState(target);
  // De onde a próxima animação parte: o que está na tela, mesmo no meio de outra.
  const shown = useRef(target);

  useEffect(() => {
    const from = shown.current;
    if (from === target) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const duration = enabled && !reduceMotion ? DURATION_MS : 0;
    const startedAt = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const progress = duration === 0 ? 1 : Math.min(1, (now - startedAt) / duration);
      const next = progress === 1 ? target : from + (target - from) * easeOutCubic(progress);
      shown.current = next;
      setValue(next);
      if (progress < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frame);
  }, [target, enabled]);

  return value;
}
