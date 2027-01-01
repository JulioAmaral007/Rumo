import { polygon, repeatOffsets, type Bounds, type Point } from "./geometry";
import type { ColorPair } from "./palettes";
import type { Sheet } from "./sheet";

export interface Pine {
  x: number;
  y: number;
  size: number;
}

/** Pinheiros de dois tons, os de trás primeiro; com `snow`, têm a ponta branca. */
export function paintPines(
  sheet: Sheet,
  pines: readonly Pine[],
  { pineLight, pineDark }: { pineLight: ColorPair; pineDark: ColorPair },
  snow?: ColorPair
): void {
  const [light, dark, tips]: [string[], string[], string[]] = [[], [], []];
  for (const { x, y, size } of [...pines].sort((a, b) => a.y - b.y)) {
    const top = y - size * 2.4;
    light.push(polygon([[x - size, y], [x, top], [x, y]]));
    dark.push(polygon([[x, y], [x, top], [x + size, y]]));
    tips.push(polygon([[x - size * 0.42, y - size * 1.4], [x, top], [x + size * 0.42, y - size * 1.4], [x, y - size * 1.15]]));
  }
  sheet.add(light.join(""), { fill: pineLight });
  sheet.add(dark.join(""), { fill: pineDark });
  if (snow) sheet.add(tips.join(""), { fill: snow });
}

/** Casinhas de frente: parede, telhado e porta. */
export function paintHouses(
  sheet: Sheet,
  places: readonly Point[],
  { wall, roof, door }: { wall: ColorPair; roof: ColorPair; door: ColorPair }
): void {
  sheet.add(
    places.map(([x, y]) => polygon([[x - 13, y - 8], [x + 13, y - 8], [x + 13, y + 6], [x - 13, y + 6]])).join(""),
    { fill: wall }
  );
  sheet.add(places.map(([x, y]) => polygon([[x - 17, y - 8], [x, y - 24], [x + 17, y - 8]])).join(""), { fill: roof });
  sheet.add(places.map(([x, y]) => polygon([[x - 3, y - 3], [x + 4, y - 3], [x + 4, y + 6], [x - 3, y + 6]])).join(""), {
    fill: door,
  });
}

/** A mesma lista de formas (centro e tamanhos) repetida por todo o terreno. */
export function repeatShapes<T extends readonly [number, number, ...number[]]>(shapes: readonly T[], bounds: Bounds): T[] {
  return repeatOffsets(bounds).flatMap(([dx, dy]) =>
    shapes.map((shape) => {
      const [x, y, ...sizes] = shape;
      // A forma continua a mesma tupla, só com o centro deslocado.
      return [x + dx, y + dy, ...sizes] as unknown as T;
    })
  );
}
