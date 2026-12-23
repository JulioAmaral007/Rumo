"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

/** Quanto a folha inferior precisa ser arrastada para baixo para fechar. */
const DRAG_CLOSE_DISTANCE = 96;

const subscribeNothing = () => () => {};

interface SheetProps {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  /**
   * `side`: painel lateral (no celular, a tela toda). `modal`: janela no centro da tela e, no celular, folha que sobe
   * do rodapé, com a alça para arrastar.
   */
  variant?: "side" | "modal";
  /** Linha de apoio sob o título (só no `modal`, a partir de `sm`; com `subtitleOnPhone`, também no celular). */
  subtitle?: string;
  subtitleOnPhone?: boolean;
  /** Etiqueta ao lado do título, como a classe de um ativo (só no `modal`). */
  badge?: React.ReactNode;
  /** Largura do `modal` de `sm` em diante: `lg` para o que tem uma tabela de números (o ativo). */
  size?: "md" | "lg" | "xl";
}

/** Largura do modal por tamanho. `xl` só alarga a partir de `lg`: abaixo disso o conteúdo empilha na janela de `md`. */
const MODAL_WIDTH = {
  md: "sm:max-w-[600px]",
  lg: "sm:max-w-[720px]",
  xl: "sm:max-w-[600px] lg:max-w-[1120px]",
} as const;

function SheetPanel({ title, onClose, children, variant = "side", subtitle, subtitleOnPhone, badge, size = "md" }: SheetProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const isModal = variant === "modal";

  // Lido já no primeiro render: depois, um campo com `autoFocus` teria tomado o foco.
  const [opener] = useState(() => document.activeElement);
  // Fechar toca a animação de saída; só no fim dela o painel sai da tela (`onAnimationEnd`).
  const [isClosing, setIsClosing] = useState(false);
  // Arrastar a alça da folha inferior: quanto ela já desceu e onde o dedo começou.
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef<number | null>(null);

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

  function handleDragStart(event: React.PointerEvent<HTMLDivElement>) {
    dragStart.current = event.clientY;
    setIsDragging(true);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function handleDragMove(event: React.PointerEvent<HTMLDivElement>) {
    if (dragStart.current === null) return;
    setDragY(Math.max(0, event.clientY - dragStart.current));
  }

  function handleDragEnd() {
    if (dragStart.current === null) return;
    dragStart.current = null;
    setIsDragging(false);
    if (dragY >= DRAG_CLOSE_DISTANCE) handleClose();
    else setDragY(0);
  }

  const dragTransform = dragY > 0 ? `translateY(${dragY}px)` : undefined;

  return (
    // Não é um <dialog> modal: ele taparia os avisos, que ficam por cima do painel.
    <div
      className={cn(
        "fixed inset-0 z-50 flex",
        isModal ? "items-end justify-center sm:items-center sm:p-6" : "justify-end",
        isClosing && "pointer-events-none"
      )}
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
        style={isModal ? ({ "--drag-y": dragTransform ?? "none", transform: dragTransform } as React.CSSProperties) : undefined}
        className={cn(
          // A barra em pílula do app; dentro da janela ela se afasta das pontas e da borda (`.scroll-pill-modal`).
          "scroll-pill @container relative flex w-full flex-col gap-5 overflow-y-auto overscroll-contain bg-surface outline-none",
          isModal && "scroll-pill-modal",
          isModal
            ? "max-h-[92dvh] rounded-t-[28px] border border-line p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-pop sm:max-h-[calc(100dvh-3rem)] sm:rounded-[28px] sm:p-8"
            : "h-full max-w-[440px] border-l border-line p-5 sm:p-7",
          isModal && MODAL_WIDTH[size],
          isModal && !isDragging && "transition-transform",
          isModal ? (isClosing ? "animate-modal-out" : "animate-modal") : isClosing ? "animate-sheet-out" : "animate-sheet"
        )}
      >
        {isModal && (
          // A alça só existe na folha do celular. Arrastar para baixo fecha; o X e o Esc fazem o mesmo.
          <div
            aria-hidden
            onPointerDown={handleDragStart}
            onPointerMove={handleDragMove}
            onPointerUp={handleDragEnd}
            onPointerCancel={handleDragEnd}
            className="-mx-5 -mt-5 flex h-8 flex-none cursor-grab touch-none items-center justify-center sm:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-line" />
          </div>
        )}
        <div className={cn("flex items-center justify-between gap-3", isModal && "max-sm:-mt-3 sm:items-start")}>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h2 id={titleId} className={cn("display min-w-0 leading-none text-ink", isModal ? "text-[22px] sm:text-[25px]" : "text-[22px]")}>
                {title}
              </h2>
              {isModal && badge}
            </div>
            {isModal && subtitle && (
              <p className={cn("mt-2 text-[12.5px] text-muted sm:text-[13px]", !subtitleOnPhone && "hidden sm:block")}>
                {subtitle}
              </p>
            )}
          </div>
          <Button variant="outline" size="icon" onClick={handleClose} aria-label="Fechar painel" className="rounded-full">
            <X className="h-[18px] w-[18px]" />
          </Button>
        </div>
        {children}
      </div>
    </div>
  );
}

/** Painel lateral (no celular, a tela toda) ou, com `variant="modal"`, janela central / folha inferior. */
export function Sheet(props: SheetProps) {
  // O portal precisa do `document`, que não existe no servidor.
  const isClient = useSyncExternalStore(subscribeNothing, () => true, () => false);
  if (!isClient) return null;

  return createPortal(<SheetPanel {...props} />, document.body);
}
