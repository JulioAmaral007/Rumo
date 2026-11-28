import type { LucideIcon } from "lucide-react";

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
 * estreito eles saem, para o texto caber: tocar na linha abre a edição, onde também se remove.
 */
export function RowActions({ actions, disabled }: RowActionsProps) {
  return (
    <div className="hidden flex-none items-center transition-opacity @md:flex [@media(hover:none)]:hidden [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-hover:opacity-100 [@media(hover:hover)]:group-focus-within:opacity-100">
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
