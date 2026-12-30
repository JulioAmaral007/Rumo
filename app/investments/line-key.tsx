import { cn } from "@/lib/utils";

import { getKindLineColor, type Kind } from "./wealth-kinds";

/** A amostra da linha de um tipo, ao lado do nome: a mesma cor e, na reserva, o mesmo tracejado do gráfico. */
export function LineKey({ kind }: { kind: Kind }) {
  return (
    <span
      aria-hidden
      className={cn("w-4 flex-none border-t-[3px]", kind === "reserve" && "border-dashed")}
      style={{ borderColor: getKindLineColor(kind) }}
    />
  );
}
