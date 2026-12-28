import type { LucideIcon } from "lucide-react";

/** Os valores ficam no fim da linha e começam todos no mesmo ponto: coluna de largura fixa, alinhada à esquerda. */
export const AMOUNT_COLUMN_CLASS = "w-24 flex-none whitespace-nowrap text-left";

interface RowAction {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
}

interface RowActionsProps {
  actions: RowAction[];
  disabled?: boolean;
}

/**
 * Botões de editar/remover de uma linha, para quem usa mouse (aparecem ao passar ou focar). No toque e em card
 * estreito eles saem, para o texto caber: tocar na linha abre a edição, onde também se remove. Ficam por cima do
 * vão que o nome deixa antes do valor, para o valor continuar no fim da linha.
 */
export function RowActions({ actions, disabled }: RowActionsProps) {
  return (
    <div className="absolute top-1/2 right-27 hidden -translate-y-1/2 items-center transition-opacity @md:flex [@media(hover:none)]:hidden [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100">
      {actions.map(({ icon: Icon, label, onClick }) => (
        <button
          key={label}
          type="button"
          onClick={onClick}
          disabled={disabled}
          aria-label={label}
          title={label}
          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-faint transition-colors hover:bg-raised hover:text-ink disabled:opacity-50"
        >
          <Icon className="h-3.5 w-3.5" />
        </button>
      ))}
    </div>
  );
}
