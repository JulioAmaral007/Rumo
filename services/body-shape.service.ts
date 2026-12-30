/** A largura do corpo visto de frente, a partir das medidas da fita: é o que dá forma ao boneco de `/workout`. Puro. */
import type { DayMeasures, MeasureKey } from "@/types/workout";

type TapeKey = Exclude<MeasureKey, "weight">;

/**
 * Para cada medida, em cm:
 * - `ratio`: quanto da volta aparece de frente. Braço, coxa e panturrilha são quase redondos (1 ÷ π); o tronco é mais
 *   largo que fundo, então um pouco mais. São proporções médias: o app não sabe a altura nem o formato de cada um;
 * - `usual`: a volta usada enquanto a pessoa não mediu;
 * - `min` e `max`: fora disso é um número pela metade ("3" a caminho de "34") ou um engano, e não deforma o desenho.
 */
const TAPE: Readonly<Record<TapeKey, { ratio: number; usual: number; min: number; max: number }>> = {
  shoulders: { ratio: 0.415, usual: 114, min: 80, max: 160 },
  chest: { ratio: 0.33, usual: 98, min: 65, max: 150 },
  waist: { ratio: 0.35, usual: 82, min: 50, max: 150 },
  hips: { ratio: 0.36, usual: 96, min: 65, max: 150 },
  arm: { ratio: 0.318, usual: 33, min: 18, max: 55 },
  thigh: { ratio: 0.318, usual: 55, min: 35, max: 85 },
  calf: { ratio: 0.318, usual: 36, min: 24, max: 55 },
};

export type BodyWidths = Readonly<Record<TapeKey, number>>;

/** A largura de frente de cada parte, em cm. `candidates` vai do mais novo ao mais antigo: vale o primeiro plausível. */
export function getBodyWidths(candidates: readonly DayMeasures[]): BodyWidths {
  const widthOf = (key: TapeKey) => {
    const { ratio, usual, min, max } = TAPE[key];
    const known = candidates.map((values) => values[key]).find((value) => value !== undefined && value >= min && value <= max);
    return (known ?? usual) * ratio;
  };
  return {
    shoulders: widthOf("shoulders"),
    chest: widthOf("chest"),
    waist: widthOf("waist"),
    hips: widthOf("hips"),
    arm: widthOf("arm"),
    thigh: widthOf("thigh"),
    calf: widthOf("calf"),
  };
}
