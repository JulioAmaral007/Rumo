"use client";

import { useEffect, useId, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { TriangleAlert } from "lucide-react";

import { Button } from "@/components/ui/button";

export interface ConfirmOptions {
  title: string;
  description?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger`: o botão de confirmar fica âmbar e o foco começa em "Cancelar". */
  tone?: "default" | "danger";
}

interface Request {
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

let current: Request | null = null;
const listeners = new Set<() => void>();

function setCurrent(next: Request | null) {
  current = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/**
 * Pergunta antes de algo sem volta, no lugar do `window.confirm`. Resolve `true` ao confirmar e `false` ao cancelar,
 * ao apertar Esc ou ao tocar fora. Precisa do `<ConfirmHost />` montado uma vez no layout.
 */
export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  // Só uma pergunta de cada vez: a anterior, se ainda estava na tela, vale como cancelada.
  current?.resolve(false);
  return new Promise((resolve) => {
    setCurrent({ options, resolve });
  });
}

function ConfirmPanel({ request }: { request: Request }) {
  const { options, resolve } = request;
  const isDanger = options.tone === "danger";
  const titleId = useId();
  const descriptionId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);
  // Lido já no primeiro render: depois, o foco já estaria no botão.
  const [opener] = useState(() => document.activeElement);

  function answer(confirmed: boolean) {
    resolve(confirmed);
    setCurrent(null);
  }

  useEffect(() => {
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    (isDanger ? cancelRef : confirmRef).current?.focus({ preventScroll: true });

    return () => {
      document.body.style.overflow = overflow;
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [isDanger, opener]);

  function handleKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      answer(false);
      return;
    }
    if (event.key !== "Tab") return;
    // O Tab dá a volta entre os dois botões.
    const first = cancelRef.current;
    const last = confirmRef.current;
    if (!first || !last) return;
    const edge = event.shiftKey ? first : last;
    if (document.activeElement === edge || document.activeElement === panelRef.current) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" onKeyDown={handleKeyDown}>
      <div className="absolute inset-0 animate-fade bg-black/60" onClick={() => answer(false)} aria-hidden />
      <div
        ref={panelRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={options.description ? descriptionId : undefined}
        tabIndex={-1}
        className="relative flex w-full max-w-[400px] animate-rise flex-col gap-4 rounded-[24px] border border-line bg-surface p-6 shadow-pop outline-none"
      >
        {isDanger && (
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-bad/15 text-bad">
            <TriangleAlert className="h-5 w-5" aria-hidden />
          </span>
        )}
        <div className="flex flex-col gap-1.5">
          <h2 id={titleId} className="display text-[22px] leading-tight text-ink">
            {options.title}
          </h2>
          {options.description && (
            <p id={descriptionId} className="text-[14px] text-muted">
              {options.description}
            </p>
          )}
        </div>
        <div className="flex flex-wrap justify-end gap-2.5">
          <Button ref={cancelRef} variant="outline" size="lg" onClick={() => answer(false)}>
            {options.cancelLabel ?? "Cancelar"}
          </Button>
          <Button
            ref={confirmRef}
            variant={isDanger ? "danger" : "primary"}
            size="lg"
            className={isDanger ? "bg-bad text-on-ink ring-0 hover:bg-bad hover:text-on-ink hover:brightness-95" : undefined}
            onClick={() => answer(true)}
          >
            {options.confirmLabel ?? "Confirmar"}
          </Button>
        </div>
      </div>
    </div>
  );
}

/** Desenha a pergunta de `confirmAction()`. Fica no layout, montado uma vez, como os avisos. */
export function ConfirmHost() {
  const request = useSyncExternalStore(
    subscribe,
    () => current,
    () => null
  );
  if (!request) return null;
  return createPortal(<ConfirmPanel request={request} />, document.body);
}
