import { cn } from "@/lib/utils";
import { HEIGHT_CM } from "@/lib/workout/body";
import type { BodyWidths } from "@/services/body-shape.service";
import type { MeasureKey } from "@/types/workout";

interface BodyFigureProps {
  /** A largura de cada parte, das medidas anotadas. */
  widths: BodyWidths;
  /** A largura de cada parte na meta: vira um contorno tracejado por cima. */
  goalWidths: BodyWidths;
  selected: MeasureKey;
  /** A medida escolhida, já escrita ("34,9 cm"); `null` sem valor. */
  value: string | null;
  onSelect: (key: MeasureKey) => void;
  className?: string;
}

type Point = readonly [x: number, y: number];

const CENTER = 150;
/** Unidades do desenho por cm: o boneco tem 400 de altura. */
const SCALE = 400 / HEIGHT_CM;
/** A altura em que cada fita passa. */
const TAPE_Y = { shoulders: 103, chest: 124, arm: 146, waist: 174, hips: 212, thigh: 250, calf: 345, weight: 427 } as const;

const round = (value: number) => Math.round(value * 10) / 10;

/** Uma curva suave que passa por todos os pontos (Catmull-Rom em Béziers), continuando de onde o traço está. */
function curveThrough(points: readonly Point[]): string {
  return points
    .slice(1)
    .map((end, index) => {
      const start = points[index];
      const before = points[index - 1] ?? start;
      const after = points[index + 2] ?? end;
      const first = [start[0] + (end[0] - before[0]) / 6, start[1] + (end[1] - before[1]) / 6];
      const second = [end[0] - (after[0] - start[0]) / 6, end[1] - (after[1] - start[1]) / 6];
      return `C${[...first, ...second, ...end].map(round).join(" ")}`;
    })
    .join("");
}

/** O contorno e as fitas, com x medido a partir do meio do corpo. */
function buildBody(widths: BodyWidths) {
  const half = (cm: number) => (cm * SCALE) / 2;
  const shoulder = half(widths.shoulders);
  const chest = half(widths.chest);
  const waist = half(widths.waist);
  const hips = half(widths.hips);
  const arm = half(widths.arm);
  const thigh = half(widths.thigh);
  const calf = half(widths.calf);

  // O braço sai do ombro e abre um pouco, para não encostar no tronco.
  const armX = Math.max(chest + 6 + arm, shoulder - arm + 8);
  const elbowX = armX + 9;
  const forearm = arm * 0.84;
  const wristX = armX + 23;
  // A coxa acompanha o quadril por fora; por dentro, uma encosta na outra.
  const thighX = Math.max(hips - thigh + 1, thigh + 1);
  const kneeX = thighX + 1;
  const knee = (thigh + calf) * 0.4;

  // Do pescoço à mão e de volta à axila; da axila ao pé; do pé à virilha. Entre um trecho e outro há um canto.
  const armSide: Point[] = [
    [10, 58], [11, 72], [22, 81], [shoulder - 13, 88], [shoulder - 2, 98], [shoulder + 2, 112],
    [armX + arm, TAPE_Y.arm], [elbowX + arm * 0.8, 176], [elbowX + 4 + forearm, 194], [wristX + 6, 232],
    [wristX + 11, 248], [wristX + 9, 266], [wristX + 3, 271], [wristX - 4, 262], [wristX - 6, 246], [wristX - 6, 232],
    [elbowX + 3 - forearm, 196], [elbowX - arm * 0.8, 176], [armX - arm, TAPE_Y.arm], [chest + 1, 121],
  ];
  const outerSide: Point[] = [
    [chest + 1, 121], [chest - 1, 136], [waist + (chest - waist) * 0.25, 158], [waist, TAPE_Y.waist],
    [waist + (hips - waist) * 0.55, 192], [hips, TAPE_Y.hips], [thighX + thigh, TAPE_Y.thigh],
    [kneeX + knee + 2, 292], [kneeX + knee, 314], [kneeX + calf + 1, TAPE_Y.calf], [kneeX + calf * 0.72, 376],
    [kneeX + 8, 402], [kneeX + 15, 415], [kneeX + 13, 420],
  ];
  const innerSide: Point[] = [
    [kneeX - 8, 420], [kneeX - 9, 414], [kneeX - 7, 402], [kneeX - calf * 0.68, 376], [kneeX - calf, TAPE_Y.calf - 4],
    [kneeX - knee, 316], [kneeX - knee, 296], [thighX - thigh, TAPE_Y.thigh], [1, 226],
  ];

  const runs = [armSide, outerSide, innerSide];
  const place = (points: readonly Point[], side: 1 | -1): Point[] => points.map(([x, y]) => [CENTER + side * x, y]);
  const right = runs.map((run) => place(run, 1));
  const left = runs.map((run) => place(run, -1).reverse()).reverse();
  const [first] = right[0];
  const outline =
    `M${first.map(round).join(" ")}` +
    [...right, ...left]
      .map((run) => `L${run[0].map(round).join(" ")}${curveThrough(run)}`)
      .join("") +
    "Z";

  const tapes: Record<MeasureKey, { from: number; to: number }> = {
    shoulders: { from: -shoulder, to: shoulder },
    chest: { from: -chest, to: chest },
    waist: { from: -waist, to: waist },
    hips: { from: -hips, to: hips },
    arm: { from: armX - arm, to: armX + arm },
    thigh: { from: thighX - thigh, to: thighX + thigh },
    calf: { from: kneeX - calf, to: kneeX + calf + 1 },
    // O peso é o corpo todo: a linha é a balança, embaixo.
    weight: { from: -58, to: 58 },
  };
  /** O ponto mais à direita do corpo em cada altura: o valor escrito fica depois dele. */
  const reach = (key: MeasureKey) => (TAPE_Y[key] < 200 ? Math.max(tapes[key].to, armX + arm) : TAPE_Y[key] < 275 ? wristX + 11 : tapes[key].to);
  return { outline, tapes, reach, chest, waist, kneeX };
}

/**
 * O corpo com os pontos de medida, na proporção das medidas anotadas. É um atalho de toque: a tabela ao lado faz o
 * mesmo pelo teclado.
 */
export function BodyFigure({ widths, goalWidths, selected, value, onSelect, className }: BodyFigureProps) {
  const { outline, tapes, reach, chest, waist, kneeX } = buildBody(widths);
  const goal = buildBody(goalWidths);
  // O valor escrito fica depois do corpo e do contorno da meta.
  const labelX = CENTER + Math.max(reach(selected), goal.reach(selected)) + 12;

  return (
    <svg viewBox="0 0 300 440" aria-hidden className={cn("mx-auto block max-w-full", className)}>
      <g className="fill-track">
        <path d="M150 11C162 11 169 20 169 34C169 48 161 64 150 64C139 64 131 48 131 34C131 20 138 11 150 11Z" />
        <path d={outline} />
      </g>
      {/* Poucos traços por dentro, só para o corpo não ser uma mancha. */}
      <g fill="none" strokeWidth="2" strokeLinecap="round" className="stroke-sunken opacity-70">
        {([1, -1] as const).map((side) => {
          const at = (x: number) => CENTER + side * x;
          return (
            <g key={side}>
              <path d={`M${at(6)} 92Q${at(20)} 87 ${at(32)} 91`} />
              <path d={`M${at(3)} 137Q${at(chest * 0.6)} 147 ${at(chest * 0.86)} 132`} />
              <path d={`M${at(waist * 0.72)} 197Q${at(waist * 0.45)} 214 ${at(9)} 221`} />
              <path d={`M${at(kneeX - 7)} 312Q${at(kneeX)} 319 ${at(kneeX + 7)} 312`} />
            </g>
          );
        })}
        <path d="M150 146V196" />
      </g>
      <path
        d={goal.outline}
        fill="none"
        strokeWidth="1.5"
        strokeDasharray="1 4.5"
        strokeLinecap="round"
        className="stroke-good"
      />

      {(Object.keys(tapes) as MeasureKey[]).map((key) => {
        const { from, to } = tapes[key];
        const y = TAPE_Y[key];
        const isSelected = key === selected;
        // A fita dá a volta no corpo: de frente, ela desce no meio. A balança é reta.
        const sag = key === "weight" ? 0 : Math.min(9, (to - from) * 0.12);
        const left = CENTER + from;
        const right = CENTER + to;
        return (
          <g key={key} onClick={() => onSelect(key)} className="cursor-pointer">
            <path d={`M${left - 8} ${y}H${right + 8}`} stroke="transparent" strokeWidth="22" />
            {isSelected && value && (
              <>
                <path d={`M${right + 5} ${y}H${labelX - 5}`} strokeWidth="1.5" strokeDasharray="1 4" strokeLinecap="round" className="stroke-faint" />
                <text x={labelX} y={y + 5} className="fill-ink text-[15px] font-bold">
                  {value}
                </text>
              </>
            )}
            <path
              d={`M${round(left)} ${y}Q${round((left + right) / 2)} ${y + sag * 2} ${round(right)} ${y}`}
              fill="none"
              strokeLinecap="round"
              strokeWidth={isSelected ? 6 : 2.5}
              className={cn("transition-[stroke-width]", isSelected ? "stroke-good" : "stroke-faint opacity-60")}
            />
          </g>
        );
      })}
    </svg>
  );
}
