import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

import { cn } from "@/lib/utils";

interface FoldButtonProps {
  isCollapsed: boolean;
  /** O que é recolhido ("Ações", "Pagamentos"): entra no nome do botão para o leitor de tela. */
  subject: string;
  /** Quantos itens a lista tem; sem isso (um card inteiro) o nome do botão não leva a contagem. */
  count?: number;
  /** O que cada item é, no singular e no plural ("ativo", "ativos"). */
  unit?: readonly [singular: string, plural: string];
  onToggle: () => void;
}

/** O botão redondo com a seta que recolhe e abre uma lista, ao lado do título dela. */
export function FoldButton({ isCollapsed, subject, count, unit, onToggle }: FoldButtonProps) {
  return (
    // A área de toque passa dos 24px do desenho (`before`), sem mexer na altura da linha.
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={!isCollapsed}
      aria-label={`${isCollapsed ? "Mostrar" : "Recolher"} ${subject}${count !== undefined && unit ? ` (${count} ${count === 1 ? unit[0] : unit[1]})` : ""}`}
      title={isCollapsed ? `Mostrar ${unit?.[1] ?? subject}` : `Recolher ${unit?.[1] ?? subject}`}
      className={cn(
        "relative flex h-6 w-6 flex-none cursor-pointer items-center justify-center rounded-full text-muted transition-colors hover:bg-sunken hover:text-ink before:absolute before:-inset-2.5 before:content-['']",
        isCollapsed && "bg-sunken text-ink"
      )}
    >
      <ChevronDown className={cn("h-4 w-4 transition-transform duration-300", isCollapsed && "-rotate-90")} aria-hidden />
    </button>
  );
}

interface FoldPanelProps {
  isCollapsed: boolean;
  children: ReactNode;
  /** Para o painel crescer dentro de um pai com altura limitada (flex-1) e o conteúdo rolar por dentro. */
  className?: string;
  innerClassName?: string;
}

/**
 * O que é recolhido. A altura vai de 0fr a 1fr (grid): anima até "auto" sem medir nada, em todo navegador atual
 * (`interpolate-size` só existe no Chrome). `inert` tira o conteúdo recolhido do Tab e do leitor de tela;
 * `prefers-reduced-motion` já zera a transição em globals.css. O conteúdo precisa de `min-h-0 overflow-hidden`,
 * que este componente põe.
 */
export function FoldPanel({ isCollapsed, children, className, innerClassName }: FoldPanelProps) {
  return (
    <div
      inert={isCollapsed}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300",
        isCollapsed ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100",
        className
      )}
    >
      <div className={cn("min-h-0 overflow-hidden", innerClassName)}>{children}</div>
    </div>
  );
}

interface FoldableBodyProps {
  isCollapsed: boolean;
  /** O espaço entre os blocos e acima do primeiro (o do card, que fica sem `gap` para o título não deixar vão). */
  className?: string;
  children: ReactNode;
}

/**
 * O corpo de um card inteiro que recolhe, tudo abaixo do título. Aberto, ocupa a altura que sobra (os cards esticados
 * da linha continuam repartindo o espaço); recolhido, fica só o título.
 */
export function FoldableBody({ isCollapsed, className, children }: FoldableBodyProps) {
  return (
    <FoldPanel isCollapsed={isCollapsed} className={cn(!isCollapsed && "min-h-0 flex-1")} innerClassName="flex flex-col">
      <div className={cn("flex flex-1 flex-col", className)}>{children}</div>
    </FoldPanel>
  );
}
