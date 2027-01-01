import { House } from "lucide-react";

import type { Point } from "@/lib/house-map/geometry";
import { placeLabels, type LabelSide } from "@/lib/house-map/labels";
import { HOME_POINT, type StreetShape } from "@/lib/house-map/streets";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type { CategoryStatus } from "@/services/house-summary.service";
import type { PurchaseCategory } from "@/types/house";

import { CATEGORY_META } from "./category";
import type { MapView } from "./use-map-view";

const PIN = "flex h-11 w-11 items-center justify-center rounded-full border-4 border-[var(--map-street-edge)] shadow-float";
const PIN_SIZE = 48;
/** Largura média de uma letra do nome, em pixels: basta para escolher o lado. */
const LETTER_WIDTH = 7.2;
const LABEL_PADDING = 28;

/** As mesmas distâncias de `lib/house-map/labels.ts`, contadas da borda do marcador (22px do centro). */
const SIDE_CLASS: Record<LabelSide, string> = {
  left: "right-[calc(100%+9px)] top-1/2 -translate-y-1/2",
  right: "left-[calc(100%+9px)] top-1/2 -translate-y-1/2",
  above: "bottom-[calc(100%+9px)] left-1/2 -translate-x-1/2",
  below: "top-[calc(100%+9px)] left-1/2 -translate-x-1/2",
  "above-left": "bottom-[calc(100%+9px)] right-2",
  "above-right": "bottom-[calc(100%+9px)] left-2",
  "below-left": "top-[calc(100%+9px)] right-2",
  "below-right": "top-[calc(100%+9px)] left-2",
};

function describeAmount({ spent, goal }: CategoryStatus): string {
  return goal === null ? `${formatCurrencyBRL(spent)}, sem meta` : `${formatCurrencyBRL(spent)} de ${goal.toLocaleString("pt-BR")}`;
}

function around([x, y]: Point) {
  return { x: x - PIN_SIZE / 2, y: y - PIN_SIZE / 2, width: PIN_SIZE, height: PIN_SIZE };
}

interface MapPinsProps {
  view: MapView;
  streets: readonly StreetShape[];
  statuses: readonly CategoryStatus[];
  selected: PurchaseCategory;
  onSelect: (category: PurchaseCategory) => void;
}

/** O marcador de cada categoria no fim da sua rua, com o nome e o gasto; tocar nele escolhe a categoria da compra. */
export function MapPins({ view, streets, statuses, selected, onSelect }: MapPinsProps) {
  const pins = streets.flatMap((street) => {
    const status = statuses.find((item) => item.category === street.category);
    if (!status) return [];
    const isSelected = street.category === selected;
    return [{ status, isSelected, point: view.toScreen(street.end), hasLabel: view.showsAllLabels || isSelected }];
  });
  const home = view.toScreen(HOME_POINT);
  const labeled = pins.filter((pin) => pin.hasLabel);
  const sides = placeLabels({
    pins: labeled.map(({ status, point }) => ({
      point,
      width: Math.max(CATEGORY_META[status.category].plural.length, describeAmount(status).length) * LETTER_WIDTH + LABEL_PADDING,
    })),
    obstacles: [home, ...pins.map((pin) => pin.point)].map(around),
    streets: streets.flatMap((street) => street.samples.map(view.toScreen)),
    bounds: view.free,
  });

  return (
    <div role="group" aria-label="Gastos do cartão no mapa" className="pointer-events-none absolute inset-0">
      <span aria-hidden className="absolute -translate-1/2" style={{ left: home[0], top: home[1] }}>
        <span className={cn(PIN, "bg-ink text-on-ink-accent")}>
          <House className="h-5 w-5" strokeWidth={2.2} />
        </span>
      </span>
      {pins.map(({ status, isSelected, point, hasLabel }) => {
        const { label, plural, icon: Icon, dot } = CATEGORY_META[status.category];
        const side = hasLabel ? sides[labeled.findIndex((pin) => pin.status === status)] : undefined;
        return (
          <button
            key={status.category}
            type="button"
            aria-pressed={isSelected}
            aria-label={`${plural}: ${describeAmount(status)}${status.over > 0 ? ", passou da meta" : ""}. Escolher ${label} para lançar`}
            onClick={() => onSelect(status.category)}
            className={cn("group pointer-events-auto absolute -translate-1/2 cursor-pointer rounded-full", isSelected && "z-10")}
            style={{ left: point[0], top: point[1] }}
          >
            <span className={cn(PIN, dot, "text-on-lime", isSelected && "ring-4 ring-ink")}>
              <Icon className="h-5 w-5" strokeWidth={2.2} aria-hidden />
            </span>
            {side && (
              <span
                className={cn(
                  "absolute rounded-[14px] px-3 py-1.5 text-left leading-[1.3] whitespace-nowrap shadow-float transition-colors",
                  SIDE_CLASS[side],
                  isSelected ? "bg-ink text-on-ink" : "bg-surface text-ink group-hover:bg-raised"
                )}
              >
                <strong className="block text-[14px] font-bold">{plural}</strong>
                <span className={cn("money block text-[13px] font-medium", !isSelected && (status.over > 0 ? "text-bad" : "text-muted"))}>
                  {status.over > 0 && "▲ "}
                  {describeAmount(status)}
                </span>
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
