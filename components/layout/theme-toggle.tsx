"use client";

import { useThemeToggle } from "@/components/layout/use-theme-toggle";

/** Um botão que alterna entre claro e escuro: no cabeçalho, ao lado do menu da conta, na tela de entrada e na landing page. */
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
