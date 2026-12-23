import { cn } from "@/lib/utils";
import type { MeasureKey } from "@/types/workout";

/** Onde cada medida é tirada, como uma linha sobre o desenho: de `from` a `to`, na altura `y`. */
const MARKS: Readonly<Record<MeasureKey, { from: number; to: number; y: number }>> = {
  shoulders: { from: 80, to: 160, y: 92 },
  chest: { from: 86, to: 154, y: 116 },
  arm: { from: 167, to: 187, y: 138 },
  waist: { from: 87, to: 153, y: 164 },
  hips: { from: 82, to: 158, y: 206 },
  thigh: { from: 122, to: 159, y: 258 },
  calf: { from: 130, to: 156, y: 344 },
  // O peso é o corpo todo: a linha é a balança, embaixo.
  weight: { from: 62, to: 178, y: 430 },
};

interface BodyFigureProps {
  selected: MeasureKey;
  onSelect: (key: MeasureKey) => void;
  className?: string;
}

/** O corpo com os pontos de medida. É um atalho de toque: a tabela ao lado faz o mesmo pelo teclado. */
export function BodyFigure({ selected, onSelect, className }: BodyFigureProps) {
  return (
    <svg viewBox="0 0 240 440" aria-hidden className={cn("mx-auto block max-w-full", className)}>
      <g className="fill-track stroke-track" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="120" cy="38" r="25" stroke="none" />
        <path d="M120 60V84" fill="none" strokeWidth="20" />
        <path d="M84 88Q120 76 156 88L151 140Q146 164 153 206H87Q94 164 89 140Z" strokeWidth="12" />
        <path d="M74 100L60 156L52 214" fill="none" strokeWidth="24" />
        <path d="M166 100L180 156L188 214" fill="none" strokeWidth="24" />
        <path d="M101 216L98 304" fill="none" strokeWidth="37" />
        <path d="M139 216L142 304" fill="none" strokeWidth="37" />
        <path d="M98 312L96 400" fill="none" strokeWidth="27" />
        <path d="M142 312L144 400" fill="none" strokeWidth="27" />
      </g>
      {(Object.keys(MARKS) as MeasureKey[]).map((key) => {
        const { from, to, y } = MARKS[key];
        const isSelected = key === selected;
        return (
          <g key={key} onClick={() => onSelect(key)} className="cursor-pointer">
            <path d={`M${from - 8} ${y}H${to + 8}`} stroke="transparent" strokeWidth="24" />
            <path
              d={`M${from} ${y}H${to}`}
              strokeLinecap="round"
              strokeWidth={isSelected ? 7 : 4}
              className={isSelected ? "stroke-good" : "stroke-faint"}
            />
          </g>
        );
      })}
    </svg>
  );
}
