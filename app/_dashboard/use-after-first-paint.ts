"use client";

import { startTransition, useEffect, useState } from "react";

/**
 * `false` até o navegador pintar a tela com `ready`; depois, `true`. Serve para o que fica abaixo
 * da dobra não atrasar o topo: no celular, desenhar tudo de uma vez segura a primeira pintura.
 */
export function useAfterFirstPaint(ready: boolean): boolean {
  const [painted, setPainted] = useState(false);

  useEffect(() => {
    if (!ready) return;

    let timer: number | undefined;
    // O callback do frame roda antes da pintura; o `setTimeout` dentro dele, depois.
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() => startTransition(() => setPainted(true)));
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [ready]);

  return painted;
}
