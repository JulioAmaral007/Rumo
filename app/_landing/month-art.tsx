import Image from "next/image";

import { SCENE_BOUNDS } from "./map-stage";

import "./month-art.css";

const THEMES = ["light", "dark"] as const;

/** O pedaço do mapa que aparece nas miniaturas, no plano de 1384 × 860. */
export interface Crop {
  x: number;
  y: number;
  width: number;
  height: number;
}

const ART_WIDTH = SCENE_BOUNDS.maxX - SCENE_BOUNDS.minX;
const ART_HEIGHT = SCENE_BOUNDS.maxY - SCENE_BOUNDS.minY;
const percent = (share: number) => `${(share * 100).toFixed(3)}%`;

interface MonthArtProps {
  monthIndex: number;
  /** Sem recorte, a paisagem fica no lugar dela no plano. */
  crop?: Crop;
}

/** A paisagem de um mês. As duas versões ficam na página, e a do outro tema, escondida, não é baixada. */
export function MonthArt({ monthIndex, crop }: MonthArtProps) {
  const style = crop
    ? {
        left: percent((SCENE_BOUNDS.minX - crop.x) / crop.width),
        top: percent((SCENE_BOUNDS.minY - crop.y) / crop.height),
        width: percent(ART_WIDTH / crop.width),
        height: percent(ART_HEIGHT / crop.height),
      }
    : { left: SCENE_BOUNDS.minX, top: SCENE_BOUNDS.minY, width: ART_WIDTH, height: ART_HEIGHT };

  return THEMES.map((theme) => (
    <Image
      key={theme}
      src={`/assets/landing/month-${String(monthIndex + 1).padStart(2, "0")}-${theme}.svg`}
      alt=""
      width={ART_WIDTH}
      height={ART_HEIGHT}
      unoptimized
      className={`landing-art-${theme} pointer-events-none absolute max-w-none`}
      style={style}
    />
  ));
}
