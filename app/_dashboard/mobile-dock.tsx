import { CalendarDays, ChartColumn, ListChecks, Plus, Wallet, type LucideIcon } from "lucide-react";

interface MobileDockProps {
  /** Só há gráficos do futuro quando existe algum gasto. */
  hasFuture: boolean;
  onAddExpense: () => void;
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

function Shortcut({ icon: Icon, label, target }: { icon: LucideIcon; label: string; target: string }) {
  return (
    <button
      type="button"
      onClick={() => scrollTo(target)}
      className="flex h-12 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md text-[10.5px] font-medium text-muted active:bg-ink/10 active:text-ink"
    >
      <Icon className="h-[18px] w-[18px]" />
      {label}
    </button>
  );
}

/** Barra de atalhos no alcance do polegar (só no celular), com "novo gasto" no meio. */
export function MobileDock({ hasFuture, onAddExpense }: MobileDockProps) {
  return (
    <nav
      aria-label="Atalhos"
      className="fixed inset-x-3 bottom-3 z-30 flex items-center gap-1 rounded-xl border border-line bg-surface/95 p-1 shadow-pop backdrop-blur sm:hidden"
    >
      <Shortcut icon={Wallet} label="Mês" target="mes" />
      <Shortcut icon={CalendarDays} label="Ganhos" target="ganhos" />
      <button
        type="button"
        onClick={onAddExpense}
        aria-label="Novo gasto"
        className="mx-1 flex h-11 w-14 flex-none cursor-pointer items-center justify-center rounded-lg bg-ink text-on-ink active:scale-95"
      >
        <Plus className="h-5 w-5" />
      </button>
      <Shortcut icon={ListChecks} label="Gastos" target="gastos" />
      <Shortcut icon={ChartColumn} label="Futuro" target={hasFuture ? "futuro" : "gastos"} />
    </nav>
  );
}
