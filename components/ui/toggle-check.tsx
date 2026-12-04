import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

interface ToggleCheckProps {
  checked: boolean;
  onClick?: () => void;
  disabled?: boolean;
  "aria-label"?: string;
}

/** Marcador: fica verde-limão quando ligado, com um pequeno "pop" ao marcar. */
function ToggleCheck({ checked, onClick, disabled, ...props }: ToggleCheckProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={checked}
      className={cn(
        "relative flex h-[26px] w-[26px] shrink-0 after:absolute after:-inset-[9px] cursor-pointer items-center justify-center rounded-[9px] border-[1.5px] transition-[background-color,border-color,color,transform] active:scale-90 disabled:opacity-50",
        checked ? "border-surplus bg-lime text-on-lime" : "border-faint hover:border-ink"
      )}
      {...props}
    >
      {checked && <Check className="h-4 w-4 animate-pop" strokeWidth={3} />}
    </button>
  );
}

export { ToggleCheck };
