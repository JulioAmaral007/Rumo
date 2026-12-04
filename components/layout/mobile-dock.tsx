"use client";

import { Plus, type LucideIcon } from "lucide-react";

import { usePageChromeValue } from "./page-chrome";

export interface DockShortcut {
  icon: LucideIcon;
  label: string;
  /** O id do card para onde a barra rola. */
  target: string;
}

/** Dois de cada lado do botão de adicionar. */
export type DockShortcuts = readonly [DockShortcut, DockShortcut, DockShortcut, DockShortcut];

interface MobileDockProps {
  shortcuts: DockShortcuts;
  addLabel: string;
  onAdd: () => void;
}

function scrollTo(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

function Shortcut({ icon: Icon, label, target }: DockShortcut) {
  return (
    <button
      type="button"
      onClick={() => scrollTo(target)}
      className="flex h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-medium text-ink transition-[background-color,transform] active:scale-95 active:bg-ink/10"
    >
      <Icon className="h-[18px] w-[18px]" />
      {label}
    </button>
  );
}

/** Barra de atalhos no alcance do polegar (só no celular), com a ação de adicionar no meio. */
function MobileDock({ shortcuts, addLabel, onAdd }: MobileDockProps) {
  const [first, second, third, fourth] = shortcuts;

  return (
    <nav
      aria-label="Atalhos"
      className="glass fixed inset-x-3 bottom-3 z-30 flex items-center gap-1 rounded-full p-1.5 sm:hidden"
    >
      <Shortcut {...first} />
      <Shortcut {...second} />
      <button
        type="button"
        onClick={onAdd}
        aria-label={addLabel}
        className="mx-1 flex h-12 w-14 flex-none cursor-pointer items-center justify-center rounded-full bg-lime text-on-lime shadow-[inset_0_1px_0_var(--glass-shine),0_2px_10px_var(--glass-shade)] transition-transform active:scale-90"
      >
        <Plus className="h-5 w-5" />
      </button>
      <Shortcut {...third} />
      <Shortcut {...fourth} />
    </nav>
  );
}

/** A barra do layout raiz: fica montada entre as páginas e mostra os atalhos que a página atual registrou. */
export function AppDock() {
  const chrome = usePageChromeValue();
  if (!chrome?.shortcuts) return null;
  return <MobileDock shortcuts={chrome.shortcuts} addLabel={chrome.addLabel} onAdd={chrome.onAdd} />;
}
