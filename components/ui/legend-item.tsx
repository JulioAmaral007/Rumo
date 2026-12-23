import { cn } from "@/lib/utils";

/** Um item de legenda: o ponto da cor, o nome, o valor e uma nota. A cor nunca fala sozinha. */
export function LegendItem({ dot, label, value, note }: { dot: string; label: string; value: string; note?: string }) {
  return (
    <li className="flex min-w-0 items-start gap-2.5">
      <span className={cn("mt-1 h-3 w-3 flex-none rounded-[4px]", dot)} aria-hidden />
      <span className="min-w-0">
        <span className="block text-[12px] text-muted">{label}</span>
        <span className="money block text-[14px] font-semibold text-ink sm:text-[15px]">{value}</span>
        {note && <span className="block text-[11.5px] text-faint">{note}</span>}
      </span>
    </li>
  );
}
