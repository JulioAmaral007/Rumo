"use client";

import { useState } from "react";

import { MonthArt } from "../_landing/month-art";
import { SCENE_BOUNDS } from "../_landing/map-stage";

const LANDSCAPES = 12;
const WIDTH = SCENE_BOUNDS.maxX - SCENE_BOUNDS.minX;
const HEIGHT = SCENE_BOUNDS.maxY - SCENE_BOUNDS.minY;
const WHOLE_MAP = { x: SCENE_BOUNDS.minX, y: SCENE_BOUNDS.minY, width: WIDTH, height: HEIGHT };

/**
 * O fundo de "Notas fiscais": uma das 12 paisagens, sorteada cada vez que a aba abre, parada atrás dos cards. Só enfeite.
 * São as imagens prontas da landing page, então a página não carrega o código que desenha os mapas. O sorteio pode ser
 * na primeira renderização porque a aba só abre com um toque: ela nunca está no primeiro HTML.
 */
export function ReceiptsBackdrop() {
  const [monthIndex] = useState(() => Math.floor(Math.random() * LANDSCAPES));

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 animate-fade overflow-hidden">
      {/* Cobre a janela inteira em qualquer proporção, sem deformar o mapa. */}
      <div
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"
        style={{ width: `max(100vw, calc(100lvh * ${WIDTH / HEIGHT}))`, aspectRatio: `${WIDTH} / ${HEIGHT}` }}
      >
        <MonthArt monthIndex={monthIndex} crop={WHOLE_MAP} />
      </div>
    </div>
  );
}
