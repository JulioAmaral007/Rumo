import { Check, type LucideIcon } from "lucide-react";

interface IconCheckProps {
  icon: LucideIcon;
  checked: boolean;
  onClick: () => void;
  "aria-label": string;
}

/** O marcador das linhas especiais (Reserva e Contas de casa): o ícone delas no lugar da caixinha, que vira o check. */
export function IconCheck({ icon, checked, onClick, ...props }: IconCheckProps) {
  const Icon = checked ? Check : icon;

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={checked}
      title={checked ? "Desmarcar" : "Marcar como paga"}
      className="relative flex h-[26px] w-[26px] shrink-0 cursor-pointer items-center justify-center text-muted transition-[color,transform] after:absolute after:-inset-[9px] hover:text-ink active:scale-90"
      {...props}
    >
      <Icon className="h-[18px] w-[18px]" aria-hidden />
    </button>
  );
}
