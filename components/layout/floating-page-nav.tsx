"use client";

import { useEffect, useState, type RefObject } from "react";

import { cn } from "@/lib/utils";

/** A distância do alto da janela em que o menu fica preso, em px. */
const STUCK_TOP = 12;
/** A moldura de vidro em volta do menu (borda de 1px + `p-0.5`): sobe isso para o menu de dentro cair no lugar exato. */
const GLASS_FRAME = 3;

interface FloatingPageNavProps {
  /** O cabeçalho da página, onde está o menu de páginas que "vira" este. */
  anchorRef: RefObject<HTMLElement | null>;
  /** O menu de páginas, a mesma peça do cabeçalho. */
  children: React.ReactNode;
}

/**
 * O menu do cabeçalho vira flutuante: ao rolar, quando ele chega ao alto da janela, a pílula de vidro ocupa o lugar dele
 * (a mesma posição, então parece que ele ficou preso) e o do cabeçalho se apaga; ao voltar ao topo, o contrário. Os
 * dois nunca aparecem juntos. O do cabeçalho se apaga pelo atributo `data-nav-floating` no próprio cabeçalho
 * (`globals.css`); a pílula flutuante fica sempre montada, para o cruzamento ser uma transição e não um corte, e
 * `inert` a tira do teclado e dos leitores de tela enquanto está apagada.
 */
export function FloatingPageNav({ anchorRef, children }: FloatingPageNavProps) {
  const [isStuck, setIsStuck] = useState(false);

  useEffect(() => {
    const header = anchorRef.current;
    if (!header) return;
    let frame = 0;

    function measure() {
      frame = 0;
      if (!header) return;
      // O menu de verdade é o filho direto do cabeçalho; a pílula flutuante também é do cabeçalho, mas vem depois.
      const nav = header.querySelector<HTMLElement>(":scope > [data-page-nav]");
      if (!nav) return;
      const stuck = nav.getBoundingClientRect().top < STUCK_TOP;
      setIsStuck(stuck);
      header.toggleAttribute("data-nav-floating", stuck);
    }
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      cancelAnimationFrame(frame);
      header.removeAttribute("data-nav-floating");
    };
  }, [anchorRef]);

  return (
    <div
      inert={!isStuck}
      className={cn(
        // Só do `sm` para cima: no celular o menu de páginas é a barra de baixo, e o do cabeçalho nem está na tela.
        "glass fixed inset-x-0 z-30 mx-auto flex w-fit items-center rounded-full p-0.5 transition-opacity max-sm:hidden",
        isStuck ? "opacity-100" : "pointer-events-none opacity-0"
      )}
      style={{ top: STUCK_TOP - GLASS_FRAME }}
    >
      {children}
    </div>
  );
}
