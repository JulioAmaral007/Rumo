/** As peças dos parques: uma lista de camadas de `path` e o que se repete entre eles (quadras, campo, prédio). */
import {
  createBlob,
  createPlacer,
  createRandom,
  createRect,
  toLine,
  toShape,
  type Point,
} from "./geometry";

/** As cores do parque: cada uma é a variável `--park-<nome>` de `globals.css`, nos dois temas. */
export type ParkTone =
  | "ground"
  | "hill-1"
  | "hill-2"
  | "hill-3"
  | "trail"
  | "path"
  | "tree"
  | "tree-soft"
  | "pine"
  | "pine-shade"
  | "lane"
  | "line"
  | "field"
  | "field-stripe"
  | "court-blue"
  | "court-orange"
  | "court-violet"
  | "water"
  | "shore"
  | "bridge"
  | "roof"
  | "wall"
  | "tile"
  | "flower-pink"
  | "flower-yellow"
  | "flower-violet";

export interface ParkLayer {
  d: string;
  fill?: ParkTone;
  stroke?: ParkTone;
  width?: number;
  opacity?: number;
}

type Segment = readonly (readonly [number, number])[];

export class Sheet {
  readonly layers: ParkLayer[] = [];

  /** Forma cheia. `edge` engrossa o contorno na mesma cor, o que arredonda os cantos. */
  fill(d: string, tone: ParkTone, edge = 0): void {
    if (d) this.layers.push(edge ? { d, fill: tone, stroke: tone, width: edge } : { d, fill: tone });
  }

  stroke(d: string, tone: ParkTone, width: number, opacity?: number): void {
    if (d) this.layers.push({ d, stroke: tone, width, opacity });
  }

  /** Manchas de grama mais escura, uma dentro da outra. */
  hills(list: readonly (readonly [x: number, y: number, radiusX: number, radiusY: number])[]): void {
    list.forEach(([x, y, radiusX, radiusY], index) => {
      this.fill(toShape(createBlob(createRandom(x + index), x, y, radiusX, radiusY, 0.12)), "hill-1");
      this.fill(toShape(createBlob(createRandom(x + index), x, y, radiusX * 0.66, radiusY * 0.66, 0.12)), "hill-2");
    });
  }

  football(x: number, y: number, width: number, height: number, angle = 0): void {
    const place = createPlacer(x, y, angle);
    const [halfW, halfH] = [width / 2, height / 2];
    this.fill(toShape(createRect(x, y, width, height, angle)), "field", 14);
    const stripes = [0, 2, 4].map((index) => {
      const [left, right] = [-halfW + (width * index) / 6, -halfW + (width * (index + 1)) / 6];
      return toShape([place(left, -halfH), place(right, -halfH), place(right, halfH), place(left, halfH)]);
    });
    this.fill(stripes.join(""), "field-stripe");
    this.marks(place, 2.5, [
      outline(halfW, halfH),
      [[0, -halfH], [0, halfH]],
      goalBox(-halfW, width * 0.14, halfH * 0.55),
      goalBox(halfW, -width * 0.14, halfH * 0.55),
      ring(height * 0.16),
    ]);
  }

  basketball(x: number, y: number, width: number, height: number, tone: ParkTone): void {
    const place = createPlacer(x, y, 0);
    const [halfW, halfH] = [width / 2 - 6, height / 2 - 6];
    this.fill(toShape(createRect(x, y, width, height)), tone, 10);
    this.marks(place, 2.5, [
      outline(halfW, halfH),
      [[0, -halfH], [0, halfH]],
      goalBox(-halfW, width * 0.2, halfH * 0.36),
      goalBox(halfW, -width * 0.2, halfH * 0.36),
      ring(height * 0.14),
    ]);
  }

  tennis(x: number, y: number, width: number, height: number, tone: ParkTone): void {
    const place = createPlacer(x, y, 0);
    const [halfW, halfH] = [width / 2 - 14, height / 2 - 10];
    const inner = halfH * 0.72;
    this.fill(toShape(createRect(x, y, width, height)), tone, 10);
    this.marks(place, 2.2, [
      outline(halfW, halfH),
      [[-halfW, -inner], [halfW, -inner]],
      [[-halfW, inner], [halfW, inner]],
      [[-halfW / 2, -inner], [-halfW / 2, inner]],
      [[halfW / 2, -inner], [halfW / 2, inner]],
      [[-halfW / 2, 0], [halfW / 2, 0]],
    ]);
    this.marks(place, 5, [[[0, -halfH - 6], [0, halfH + 6]]]);
  }

  /** Um prédio visto de cima e um pouco de frente. Devolve o telhado, para desenhar sobre ele. */
  building(base: readonly Point[], height: number, roof: ParkTone, wall: ParkTone): Point[] {
    const top = base.map(([x, y]): Point => [x, y - height]);
    const walls = base.map((corner, index) => {
      const next = (index + 1) % base.length;
      // Só as paredes viradas para quem olha.
      return base[next][0] < corner[0] - 0.01 ? toShape([top[index], top[next], base[next], corner]) : "";
    });
    this.fill(walls.join(""), wall);
    this.fill(toShape(top), roof);
    return top;
  }

  private marks(place: (u: number, v: number) => Point, width: number, segments: readonly Segment[]): void {
    this.stroke(segments.map((segment) => toLine(segment.map(([u, v]) => place(u, v)))).join(""), "line", width);
  }
}

function outline(halfW: number, halfH: number): Segment {
  return [[-halfW, -halfH], [halfW, -halfH], [halfW, halfH], [-halfW, halfH], [-halfW, -halfH]];
}

function goalBox(edge: number, depth: number, halfH: number): Segment {
  return [[edge, -halfH], [edge + depth, -halfH], [edge + depth, halfH], [edge, halfH]];
}

function ring(radius: number): Segment {
  return Array.from({ length: 25 }, (_, index) => {
    const turn = (index * Math.PI) / 12;
    return [radius * Math.cos(turn), radius * Math.sin(turn)] as const;
  });
}
