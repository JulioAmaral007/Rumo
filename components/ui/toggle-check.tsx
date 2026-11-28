import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

interface ToggleCheckProps {
  checked: boolean;
  onClick?: () => void;
  disabled?: boolean;
  "aria-label"?: string;
}

/** Marcador: preenchido quando ligado, com um pequeno "pop" ao marcar. */
function ToggleCheck({ checked, onClick, disabled, ...props }: ToggleCheckProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={checked}
      className={cn(
        "relative flex h-6 w-6 shrink-0 after:absolute after:-inset-2 cursor-pointer items-center justify-center rounded-md transition-colors disabled:opacity-50",
        checked ? "bg-ink text-on-ink" : "bg-surface ring-2 ring-inset ring-line hover:ring-ink/40"
      )}
      {...props}
    >
      {checked && <Check className="h-3.5 w-3.5 animate-pop" strokeWidth={3} />}
    </button>
  );
}

export { ToggleCheck };
