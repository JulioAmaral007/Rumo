"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useAnchoredPopover } from "@/components/ui/use-anchored-popover";
import {
  MONTH_NAMES,
  WEEKDAY_NAMES,
  addDaysToDate,
  dateInMonth,
  dayLabel,
  daysInMonth,
  isDateValue,
  makeMonthKey,
  monthName,
  shiftMonth,
  todayDateValue,
  weekdayOfDate,
} from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

const POPOVER_WIDTH = 320;
const POPOVER_HEIGHT = 410;
const FOCUSABLE = 'button:not([disabled]):not([tabindex="-1"])';
const WEEKDAY_INITIALS = ["D", "S", "T", "Q", "Q", "S", "S"];

interface DatePickerProps {
  id?: string;
  /** "YYYY-MM-DD", ou vazio. */
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  /** Primeiro e último dia que podem ser escolhidos ("YYYY-MM-DD"). */
  min?: string;
  max?: string;
  /** Do `useController`, para o formulário focar o campo quando há erro. */
  ref?: (node: HTMLButtonElement | null) => void;
  "aria-invalid"?: boolean;
  /** `inline`: só o dia por extenso, com a seta, no lugar do campo. */
  variant?: "field" | "inline";
}

/** "05/12/2026". */
function formatDate(date: string): string {
  return `${date.slice(8, 10)}/${date.slice(5, 7)}/${date.slice(0, 4)}`;
}

/** "sábado, 5 de dezembro de 2026", para quem usa leitor de tela. */
function spokenDate(date: string): string {
  const month = date.slice(0, 7);
  return `${WEEKDAY_NAMES[weekdayOfDate(date)].toLowerCase()}, ${Number(date.slice(8))} de ${monthName(month)} de ${date.slice(0, 4)}`;
}

/** Seletor de data no desenho do app: no lugar do `<input type="date">` do navegador. */
export function DatePicker({ id, value, onChange, onBlur, min, max, ref, "aria-invalid": invalid, variant = "field" }: DatePickerProps) {
  const { isOpen, position, popoverRef, bindTrigger, show, hide } = useAnchoredPopover({
    width: POPOVER_WIDTH,
    height: POPOVER_HEIGHT,
  });
  const [mode, setMode] = useState<"days" | "months">("days");
  /** O dia que tem o foco no calendário (não é, ainda, o escolhido). */
  const [cursor, setCursor] = useState(value);

  const gridRef = useRef<HTMLDivElement>(null);
  const shouldFocusDay = useRef(false);

  const setTriggerRef = useCallback(
    (node: HTMLButtonElement | null) => {
      bindTrigger(node);
      ref?.(node);
    },
    [bindTrigger, ref]
  );

  const clamp = useCallback(
    (date: string) => {
      if (max && date > max) return max;
      if (min && date < min) return min;
      return date;
    },
    [min, max]
  );

  function open() {
    setCursor(clamp(isDateValue(value) ? value : todayDateValue()));
    setMode("days");
    shouldFocusDay.current = true;
    show();
  }

  // O foco vai para o dia do cursor: ao abrir e depois de cada seta.
  useEffect(() => {
    if (!shouldFocusDay.current || !isOpen || mode !== "days") return;
    shouldFocusDay.current = false;
    gridRef.current?.querySelector<HTMLElement>(`[data-date="${cursor}"]`)?.focus({ preventScroll: true });
  });

  function monthIsReachable(month: MonthKey) {
    return (!min || dateInMonth(month, daysInMonth(month)) >= min) && (!max || dateInMonth(month, 1) <= max);
  }

  function moveToMonth(month: MonthKey) {
    const day = Math.min(Number(cursor.slice(8)), daysInMonth(month));
    setCursor(clamp(dateInMonth(month, day)));
  }

  function moveTo(date: string) {
    shouldFocusDay.current = true;
    setCursor(clamp(date));
  }

  function select(date: string) {
    onChange(date);
    hide(true);
  }

  function handleGridKeyDown(event: React.KeyboardEvent) {
    const weekday = weekdayOfDate(cursor);
    const month = cursor.slice(0, 7);
    const steps: Record<string, string> = {
      ArrowLeft: addDaysToDate(cursor, -1),
      ArrowRight: addDaysToDate(cursor, 1),
      ArrowUp: addDaysToDate(cursor, -7),
      ArrowDown: addDaysToDate(cursor, 7),
      Home: addDaysToDate(cursor, -weekday),
      End: addDaysToDate(cursor, 6 - weekday),
      PageUp: dateInMonth(shiftMonth(month, event.shiftKey ? -12 : -1), 1),
      PageDown: dateInMonth(shiftMonth(month, event.shiftKey ? 12 : 1), 1),
    };
    const target = steps[event.key];
    if (!target) return;
    event.preventDefault();
    if (event.key === "PageUp" || event.key === "PageDown") {
      const next = target.slice(0, 7);
      moveTo(dateInMonth(next, Math.min(Number(cursor.slice(8)), daysInMonth(next))));
    } else {
      moveTo(target);
    }
  }

  // O painel lateral também escuta Esc e Tab: o que acontece aqui dentro não pode chegar até ele.
  function handlePopoverKeyDown(event: React.KeyboardEvent) {
    event.stopPropagation();
    if (event.key === "Escape") {
      event.preventDefault();
      hide(true);
      return;
    }
    if (event.key !== "Tab") return;
    const items = popoverRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
    const first = items?.[0];
    const last = items?.[items.length - 1];
    if (!first || !last) return;
    const edge = event.shiftKey ? first : last;
    if (document.activeElement === edge) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }

  const hasValue = isDateValue(value);
  const view = cursor.slice(0, 7);
  const viewYear = Number(cursor.slice(0, 4));

  const isInline = variant === "inline";

  return (
    <>
      <button
        ref={setTriggerRef}
        id={id}
        type="button"
        onClick={() => (isOpen ? hide(false) : open())}
        onBlur={onBlur}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-invalid={invalid}
        aria-label={isInline && hasValue ? `Escolher outro dia. Agora: ${spokenDate(value)}` : undefined}
        className={cn(
          isInline
            ? "-my-2.5 flex min-h-11 cursor-pointer items-center gap-2 text-left text-[14px] font-medium text-ink hover:opacity-80"
            : "flex h-12 w-full cursor-pointer items-center gap-2 rounded-[14px] bg-sunken px-3.5 text-left text-[16px] outline-none ring-1 ring-inset ring-line transition-shadow hover:ring-ink/40 focus-visible:ring-ink",
          isOpen && !isInline && "ring-ink",
          invalid && "ring-bad/60"
        )}
      >
        <CalendarDays className={cn("h-4 w-4 shrink-0", isInline ? "text-ink" : "text-faint")} />
        <span className={cn("min-w-0", isInline ? "underline underline-offset-[3px]" : "flex-1 truncate")}>
          {isInline && hasValue ? (
            dayLabel(value)
          ) : hasValue ? (
            <>
              <span className="text-ink">{formatDate(value)}</span>
              <span className="text-faint"> · {WEEKDAY_NAMES[weekdayOfDate(value)].slice(0, 3).toLowerCase()}</span>
            </>
          ) : (
            <span className="text-faint">Escolher data</span>
          )}
        </span>
      </button>

      {isOpen &&
        position &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Escolher data"
            onKeyDown={handlePopoverKeyDown}
            style={{
              left: position.left,
              width: position.width,
              maxHeight: position.maxHeight,
              top: position.top,
              bottom: position.bottom,
            }}
            className="fixed z-[60] animate-fade overflow-y-auto overscroll-contain rounded-[20px] border border-line bg-surface p-3 text-ink shadow-pop"
          >
            <div className="mb-2 flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                aria-label={mode === "days" ? "Mês anterior" : "Ano anterior"}
                disabled={!monthIsReachable(shiftMonth(view, mode === "days" ? -1 : -12))}
                onClick={() => moveToMonth(shiftMonth(view, mode === "days" ? -1 : -12))}
              >
                <ChevronLeft className="h-[18px] w-[18px]" />
              </Button>
              <button
                type="button"
                aria-live="polite"
                aria-label={mode === "days" ? "Escolher outro mês ou ano" : "Voltar para os dias"}
                onClick={() => setMode(mode === "days" ? "months" : "days")}
                className="display h-10 min-w-0 flex-1 cursor-pointer truncate rounded-full px-3 text-[15px] text-ink transition-colors hover:bg-ink/5"
              >
                {mode === "days" ? `${MONTH_NAMES[Number(view.slice(5)) - 1]} ${viewYear}` : viewYear}
              </button>
              <Button
                variant="ghost"
                size="icon"
                className="h-10 w-10"
                aria-label={mode === "days" ? "Próximo mês" : "Próximo ano"}
                disabled={!monthIsReachable(shiftMonth(view, mode === "days" ? 1 : 12))}
                onClick={() => moveToMonth(shiftMonth(view, mode === "days" ? 1 : 12))}
              >
                <ChevronRight className="h-[18px] w-[18px]" />
              </Button>
            </div>

            {mode === "days" ? (
              <>
                <div className="grid grid-cols-7 pb-1" aria-hidden>
                  {WEEKDAY_INITIALS.map((initial, index) => (
                    <span key={index} className="eyebrow py-1 text-center">
                      {initial}
                    </span>
                  ))}
                </div>
                <div ref={gridRef} onKeyDown={handleGridKeyDown} className="grid grid-cols-7 gap-y-0.5">
                  {Array.from({ length: weekdayOfDate(dateInMonth(view, 1)) }, (_, index) => (
                    <span key={`blank-${index}`} />
                  ))}
                  {Array.from({ length: daysInMonth(view) }, (_, index) => {
                    const date = dateInMonth(view, index + 1);
                    const isSelected = date === value;
                    const isToday = date === todayDateValue();
                    return (
                      <button
                        key={date}
                        type="button"
                        data-date={date}
                        tabIndex={date === cursor ? 0 : -1}
                        disabled={(!!min && date < min) || (!!max && date > max)}
                        aria-label={spokenDate(date)}
                        aria-pressed={isSelected}
                        aria-current={isToday ? "date" : undefined}
                        onClick={() => select(date)}
                        className={cn(
                          "flex h-10 w-full cursor-pointer items-center justify-center rounded-full text-[13px] transition-colors hover:bg-ink/5 disabled:pointer-events-none disabled:opacity-30",
                          isToday && !isSelected && "font-semibold ring-1 ring-inset ring-ink/40",
                          isSelected && "bg-lime font-semibold text-on-lime hover:bg-lime hover:brightness-95"
                        )}
                      >
                        {index + 1}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-1.5 pb-1">
                {MONTH_NAMES.map((name, index) => {
                  const month = makeMonthKey(viewYear, index);
                  const isCurrent = month === view;
                  return (
                    <button
                      key={name}
                      type="button"
                      disabled={!monthIsReachable(month)}
                      aria-pressed={isCurrent}
                      onClick={() => {
                        moveToMonth(month);
                        shouldFocusDay.current = true;
                        setMode("days");
                      }}
                      className={cn(
                        "h-11 cursor-pointer rounded-full text-[13px] transition-colors hover:bg-ink/5 disabled:pointer-events-none disabled:opacity-30",
                        isCurrent && "bg-lime-soft font-semibold ring-1 ring-inset ring-lime-line"
                      )}
                    >
                      {name.slice(0, 3)}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
              <span className="px-2 text-[12.5px] text-muted">{hasValue ? formatDate(value) : "Sem data"}</span>
              <Button
                variant="outline"
                size="sm"
                disabled={clamp(todayDateValue()) !== todayDateValue()}
                onClick={() => select(todayDateValue())}
              >
                Hoje
              </Button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
