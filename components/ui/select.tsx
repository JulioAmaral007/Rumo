"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

import { useAnchoredPopover } from "@/components/ui/use-anchored-popover";
import { cn } from "@/lib/utils";

const ROW_HEIGHT = 44;
const MAX_LIST_HEIGHT = 288;
/** Quanto tempo uma letra digitada ainda conta como parte da mesma busca. */
const TYPEAHEAD_MS = 600;

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  id?: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  "aria-label"?: string;
}

/** Lista de opções no desenho do app: no lugar do `<select>` do navegador, que abre a lista do sistema. */
export function Select({ id, value, options, onChange, placeholder = "Escolher", "aria-label": ariaLabel }: SelectProps) {
  const listId = useId();
  const { isOpen, position, popoverRef, bindTrigger, show, hide } = useAnchoredPopover({
    width: "trigger",
    height: Math.min(options.length * ROW_HEIGHT + 12, MAX_LIST_HEIGHT),
  });
  const selectedIndex = options.findIndex((option) => option.value === value);
  const [activeIndex, setActiveIndex] = useState(Math.max(selectedIndex, 0));
  const typed = useRef({ text: "", at: 0 });

  const open = useCallback(() => {
    setActiveIndex(Math.max(selectedIndex, 0));
    show();
  }, [selectedIndex, show]);

  // O foco vai para a lista, que fica com a opção ativa em `aria-activedescendant`.
  useEffect(() => {
    if (isOpen) popoverRef.current?.focus({ preventScroll: true });
  }, [isOpen, popoverRef]);

  // A opção ativa nunca fica escondida pela rolagem.
  useEffect(() => {
    if (isOpen) popoverRef.current?.querySelector(`[data-index="${activeIndex}"]`)?.scrollIntoView({ block: "nearest" });
  }, [isOpen, activeIndex, popoverRef]);

  function choose(index: number) {
    const option = options[index];
    if (option) onChange(option.value);
    hide(true);
  }

  function handleTriggerKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!isOpen) open();
    }
  }

  // O painel lateral também escuta Esc e Tab: o que acontece aqui dentro não pode chegar até ele.
  function handleListKeyDown(event: React.KeyboardEvent) {
    event.stopPropagation();
    const last = options.length - 1;
    switch (event.key) {
      case "Escape":
        event.preventDefault();
        hide(true);
        return;
      case "Tab":
        // O foco volta para o botão e o Tab segue dali.
        hide(true);
        return;
      case "ArrowDown":
        setActiveIndex(Math.min(activeIndex + 1, last));
        break;
      case "ArrowUp":
        setActiveIndex(Math.max(activeIndex - 1, 0));
        break;
      case "Home":
        setActiveIndex(0);
        break;
      case "End":
        setActiveIndex(last);
        break;
      case "Enter":
      case " ":
        event.preventDefault();
        choose(activeIndex);
        return;
      default: {
        if (event.key.length !== 1 || event.ctrlKey || event.metaKey || event.altKey) return;
        // Digitar "pe" leva ao primeiro ativo que começa com "pe"; uma letra repetida passa para o seguinte.
        const now = Date.now();
        const search = now - typed.current.at > TYPEAHEAD_MS ? event.key : typed.current.text + event.key;
        typed.current = { text: search, at: now };
        const cycle = search.length > 1 && [...search].every((letter) => letter === search[0]) ? search[0] : search;
        const from = cycle.length === 1 ? activeIndex + 1 : activeIndex;
        const ordered = Array.from({ length: options.length }, (_, offset) => (from + offset) % options.length);
        const match = ordered.find((index) => options[index].label.toLowerCase().startsWith(cycle.toLowerCase()));
        if (match !== undefined) setActiveIndex(match);
        return;
      }
    }
    event.preventDefault();
  }

  const selected = options[selectedIndex];

  return (
    <>
      <button
        ref={bindTrigger}
        id={id}
        type="button"
        onClick={() => (isOpen ? hide(false) : open())}
        onKeyDown={handleTriggerKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-label={ariaLabel}
        className={cn(
          "flex h-12 w-full cursor-pointer items-center gap-2 rounded-[14px] bg-sunken px-3.5 text-left text-[16px] outline-none ring-1 ring-inset ring-line transition-shadow hover:ring-ink/40 focus-visible:ring-ink",
          isOpen && "ring-ink"
        )}
      >
        <span className={cn("min-w-0 flex-1 truncate", selected ? "text-ink" : "text-faint")}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          className={cn("h-4 w-4 shrink-0 text-faint transition-transform", isOpen && "rotate-180")}
          aria-hidden
        />
      </button>

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={popoverRef}
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={ariaLabel}
            aria-activedescendant={`${listId}-${activeIndex}`}
            onKeyDown={handleListKeyDown}
            style={{
              left: position.left,
              width: position.width,
              maxHeight: Math.min(position.maxHeight, MAX_LIST_HEIGHT),
              top: position.top,
              bottom: position.bottom,
            }}
            className="fixed z-[60] animate-fade overflow-y-auto overscroll-contain rounded-[20px] border border-line bg-surface p-1.5 text-ink shadow-pop outline-none"
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              return (
                <div
                  key={option.value}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  data-index={index}
                  onPointerMove={() => activeIndex !== index && setActiveIndex(index)}
                  onClick={() => choose(index)}
                  className={cn(
                    "flex h-11 cursor-pointer items-center gap-2 rounded-full px-3.5 text-[15px] transition-colors",
                    index === activeIndex && "bg-ink/5",
                    isSelected && "font-semibold"
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{option.label}</span>
                  {isSelected && (
                    <span className="flex h-5 w-5 flex-none items-center justify-center rounded-full bg-lime text-on-lime">
                      <Check className="h-3 w-3" strokeWidth={3} aria-hidden />
                    </span>
                  )}
                </div>
              );
            })}
          </div>,
          document.body
        )}
    </>
  );
}
