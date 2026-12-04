"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

const subscribeNothing = () => () => {};

interface SheetProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}

function SheetPanel({ title, onClose, children }: SheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);

  // Lido já no primeiro render: depois, um campo com `autoFocus` teria tomado o foco.
  const [opener] = useState(() => document.activeElement);
  // Fechar toca a animação de saída; só no fim dela o painel sai da tela (`onAnimationEnd`).
  const [isClosing, setIsClosing] = useState(false);

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();

    return () => {
      document.body.style.overflow = overflow;
      // Ao fechar, o foco volta para quem abriu. (No modo estrito o painel continua na tela.)
      if (!panel?.isConnected && opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, [opener]);

  function handleClose() {
    setIsClosing(true);
  }

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      handleClose();
      return;
    }
    if (event.key !== "Tab") return;

    // O Tab dá a volta dentro do painel.
    const items = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    const first = items?.[0];
    const last = items?.[items.length - 1];
    if (!first || !last) return;
    const edge = event.shiftKey ? first : last;
    if (document.activeElement === edge || document.activeElement === panelRef.current) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return (
    // Não é um <dialog> modal: ele taparia os avisos, que ficam por cima do painel.
    <div
      className={cn("fixed inset-0 z-50 flex justify-end", isClosing && "pointer-events-none")}
      onKeyDown={handleKeyDown}
    >
      <div
        className={cn("absolute inset-0 bg-black/60", isClosing ? "animate-fade-out" : "animate-fade")}
        onClick={handleClose}
        aria-hidden
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onAnimationEnd={(event) => {
          if (isClosing && event.target === event.currentTarget) onClose();
        }}
        className={cn(
          "@container relative flex h-full w-full max-w-[440px] flex-col gap-5 overflow-y-auto overscroll-contain border-l border-line bg-surface p-5 outline-none sm:p-7",
          isClosing ? "animate-sheet-out" : "animate-sheet"
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="display min-w-0 text-[26px] leading-none text-ink">
            {title}
          </h2>
          <Button variant="outline" size="icon" onClick={handleClose} aria-label="Fechar painel">
            <X className="h-[18px] w-[18px]" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Painel lateral (no celular, a tela toda): é onde se cadastra, edita e ajusta o valor da hora. */
export function Sheet(props: SheetProps) {
  // O portal precisa do `document`, que não existe no servidor.
  const isClient = useSyncExternalStore(subscribeNothing, () => true, () => false);
  if (!isClient) return null;

  return createPortal(<SheetPanel {...props} />, document.body);
}
