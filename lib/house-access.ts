import type { AppData } from "@/types/app-data";
import type { House, LinkedHouse } from "@/types/house";

/** A conta pessoal pode abrir e editar a casa ligada a ela (e não só ler a própria parte). */
export const canOpenHouse = (link: LinkedHouse | null): boolean => Boolean(link?.houseId);

/** A casa que a página Casa mostra e grava: a da conta ligada, quando há uma; senão a da própria conta. */
export function getActiveHouse({ house, linkedHouse }: Pick<AppData, "house" | "linkedHouse">): House {
  return linkedHouse?.houseId ? linkedHouse.house : house;
}
