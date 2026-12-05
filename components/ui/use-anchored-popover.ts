"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MARGIN = 8;
const GAP = 6;

export interface PopoverPosition {
  left: number;
  width: number;
  maxHeight: number;
  top?: number;
  bottom?: number;
}

interface AnchoredPopoverOptions {
  /** Largura do popover em px, ou `"trigger"` para a do botão que o abre. */
  width: number | "trigger";
  /** Altura aproximada, só para decidir se abre para cima ou para baixo. */
  height: number;
}

/**
 * Um popover preso a um botão, desenhado com `position: fixed` (o painel lateral rola e cortaria um absoluto).
 * Fecha com um toque fora; rolar a página ou o painel leva o popover junto. Quem usa desenha o popover
 * (num portal, com `ref={popoverRef}` e `style` vindo de `position`) e cuida do Esc e do Tab.
 */
export function useAnchoredPopover({ width, height }: AnchoredPopoverOptions) {
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<PopoverPosition | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const bindTrigger = useCallback((node: HTMLButtonElement | null) => {
    triggerRef.current = node;
  }, []);

  const place = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const maxWidth = window.innerWidth - MARGIN * 2;
    const wide = Math.min(width === "trigger" ? rect.width : width, maxWidth);
    const left = Math.min(Math.max(rect.left, MARGIN), window.innerWidth - wide - MARGIN);
    const below = window.innerHeight - rect.bottom - GAP - MARGIN;
    const above = rect.top - GAP - MARGIN;
    const openAbove = below < height && above > below;
    setPosition(
      openAbove
        ? { left, width: wide, maxHeight: above, bottom: window.innerHeight - rect.top + GAP }
        : { left, width: wide, maxHeight: below, top: rect.bottom + GAP }
    );
  }, [width, height]);

  const show = useCallback(() => {
    place();
    setIsOpen(true);
  }, [place]);

  const hide = useCallback((returnFocus: boolean) => {
    setIsOpen(false);
    if (returnFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    function handlePointerDown(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (popoverRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setIsOpen(false);
    }
    document.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [isOpen, place]);

  return { isOpen, position, popoverRef, bindTrigger, show, hide };
}
