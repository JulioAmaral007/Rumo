"use client";

import { useThemeToggle } from "@/components/layout/use-theme-toggle";

/** Um botão que alterna entre claro e escuro. Só a tela de entrada e a landing page o usam: nas outras, ele está no menu da conta. */
export function ThemeToggle() {
  const { icon: Icon, label, nextLabel, toggle } = useThemeToggle();

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Tema ${label}. Mudar para ${nextLabel}`}
      title={`Tema: ${label}`}
      className="flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-raised"
    >
      <Icon className="h-[18px] w-[18px]" />
    </button>
  );
}
