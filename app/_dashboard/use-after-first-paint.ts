"use client";

import { startTransition, useEffect, useState } from "react";

/** Depois da primeira pintura da sessão, trocar de página já desenha tudo de uma vez: sem as colunas sumindo e voltando. */
let hasPaintedBefore = false;

/**
 * `false` até o navegador pintar a tela com `ready`; depois, `true`. Serve para o que fica abaixo
 * da dobra não atrasar o topo: no celular, desenhar tudo de uma vez segura a primeira pintura.
 */
export function useAfterFirstPaint(ready: boolean): boolean {
  const [painted, setPainted] = useState(hasPaintedBefore);

  useEffect(() => {
    if (!ready) return;

    let timer: number | undefined;
    // O callback do frame roda antes da pintura; o `setTimeout` dentro dele, depois.
    const frame = requestAnimationFrame(() => {
      timer = window.setTimeout(() =>
        startTransition(() => {
          hasPaintedBefore = true;
          setPainted(true);
        })
      );
    });
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [ready]);

  return painted;
}
