"use client";

import { useEffect, useState } from "react";
import { Plus, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

import { usePageChromeValue } from "./page-chrome";

export interface DockShortcut {
  icon: LucideIcon;
  label: string;
  /** O id do card para onde a barra rola, e que ela marca enquanto ele está na tela. */
  target: string;
  /** Faz outra coisa no lugar de só rolar até o card (a barra continua marcando o `target`). */
  onSelect?: () => void;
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

/** A linha (em fração da altura da janela) que decide qual seção a barra marca: a última que já passou dela. */
const READING_LINE = 0.4;

/**
 * Qual dos cards da barra está sendo lido. É o último, na ordem da tela, cujo topo já passou da linha de leitura;
 * no fim da página vale o último, que talvez nunca consiga chegar até a linha.
 */
function useActiveSection(targets: readonly string[]): string | null {
  const [active, setActive] = useState<string | null>(null);
  const key = targets.join("|");

  useEffect(() => {
    const ids = key.split("|");
    let frame = 0;

    function measure() {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      let found: string | null = null;
      let foundTop = -Infinity;
      for (const id of ids) {
        const top = document.getElementById(id)?.getBoundingClientRect().top;
        if (top === undefined) continue;
        if (top <= line && top > foundTop) {
          found = id;
          foundTop = top;
        }
      }
      if (atEnd) {
        // O último que existe na página.
        found = ids.findLast((id) => document.getElementById(id) !== null) ?? found;
      }
      setActive(found);
    }

    function schedule() {
      if (frame === 0) frame = requestAnimationFrame(measure);
    }

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame !== 0) cancelAnimationFrame(frame);
    };
  }, [key]);

  return active;
}

interface DockButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  "aria-label"?: string;
  /** O card deste botão é o que está sendo lido. */
  isCurrent?: boolean;
}

function DockButton({ icon: Icon, label, onClick, "aria-label": ariaLabel, isCurrent = false }: DockButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      aria-current={isCurrent ? "location" : undefined}
      className={cn(
        "flex h-12 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-full text-[11px] font-medium text-ink transition-[background-color,transform] active:scale-95 active:bg-ink/10",
        // O mesmo verde da pílula do menu de páginas.
        isCurrent && "bg-lime-soft ring-1 ring-inset ring-lime-line"
      )}
    >
      <Icon className="h-[18px] w-[18px]" />
      {label}
    </button>
  );
}

function Shortcut({ icon, label, target, onSelect, isCurrent }: DockShortcut & { isCurrent: boolean }) {
  return <DockButton icon={icon} label={label} onClick={onSelect ?? (() => scrollTo(target))} isCurrent={isCurrent} />;
}

/** Barra de atalhos no alcance do polegar (só no celular), com a ação de adicionar no meio. */
function MobileDock({ shortcuts, addLabel, onAdd }: MobileDockProps) {
  const [first, second, third, fourth] = shortcuts;
  const current = useActiveSection(shortcuts.map((shortcut) => shortcut.target));

  return (
    <nav
      aria-label="Atalhos"
      className="glass fixed inset-x-3 bottom-3 z-30 flex items-center gap-1 rounded-full p-1.5 sm:hidden"
    >
      <Shortcut {...first} isCurrent={current === first.target} />
      <Shortcut {...second} isCurrent={current === second.target} />
      {/* O texto é curto; o nome completo da ação vai no `aria-label`. */}
      <DockButton icon={Plus} label="Novo" onClick={onAdd} aria-label={addLabel} />
      <Shortcut {...third} isCurrent={current === third.target} />
      <Shortcut {...fourth} isCurrent={current === fourth.target} />
    </nav>
  );
}

/** A barra do layout raiz: fica montada entre as páginas e mostra os atalhos que a página atual registrou. */
export function AppDock() {
  const chrome = usePageChromeValue();
  if (!chrome?.shortcuts) return null;
  return <MobileDock shortcuts={chrome.shortcuts} addLabel={chrome.addLabel} onAdd={chrome.onAdd} />;
}
