"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { ChartColumn, Dumbbell, LayoutDashboard } from "lucide-react";

import { PILL_OPTION, PILL_OPTION_IDLE, PILL_OPTION_SELECTED, PILL_THUMB, PILL_TRACK } from "@/components/ui/pill-styles";
import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

const PAGES = [
  { id: "dashboard", href: "/", label: "Painel", icon: LayoutDashboard },
  { id: "investments", href: "/investments", label: "Investimentos", icon: ChartColumn },
  { id: "workout", href: "/workout", label: "Treino", icon: Dumbbell },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

/** Põe a pílula sob o botão de `page`. Sem `animate`, ela vai direto (primeira medida, janela mudando de tamanho). */
function placePill(nav: HTMLElement, pill: HTMLElement, page: PageId | null, animate: boolean) {
  const link = page ? nav.querySelector<HTMLElement>(`[data-page="${page}"]`) : null;
  if (!animate) pill.style.transition = "none";
  pill.style.opacity = link ? "1" : "0";
  if (link) {
    pill.style.transform = `translateX(${link.offsetLeft}px)`;
    pill.style.width = `${link.offsetWidth}px`;
  }
  if (!animate) {
    void pill.offsetWidth; // fixa a posição antes de devolver a transição
    pill.style.transition = "";
  }
}

/** Daqui em diante, trocar de página não refaz a entrada dos cards: a tela só troca de conteúdo. */
function markSoftNavigation() {
  document.documentElement.dataset.nav = "soft";
}

interface PageNavProps {
  /** `null` fora das páginas do menu: nenhum botão fica marcado. */
  current: PageId | null;
  /** O mês na tela, que a outra página mantém. */
  month?: MonthKey;
}

/**
 * As páginas do app. Abaixo de 768px, só os ícones. Vive no cabeçalho do layout raiz, então continua montado entre
 * as páginas: a pílula é um elemento só, que desliza de um botão ao outro com uma transição de CSS.
 */
export function PageNav({ current, month }: PageNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  // O clique move a pílula na hora, sem esperar a página nova chegar. Vale enquanto a página ainda é a de origem.
  const [pending, setPending] = useState<{ from: PageId | null; to: PageId } | null>(null);
  const shown = pending !== null && pending.from === current ? pending.to : current;
  const shownRef = useRef(shown);

  useLayoutEffect(() => {
    shownRef.current = shown;
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    // Antes da primeira medida, quem desenha a pílula é o próprio botão (ver `[data-page-nav]` em globals.css).
    placePill(nav, pill, shown, nav.dataset.ready !== undefined);
    nav.dataset.ready = "";
  }, [shown]);

  // A largura dos botões muda com a janela (abaixo de 768px só ficam os ícones) e quando a fonte chega.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let width = nav.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (nav.offsetWidth === width || !pillRef.current) return;
      width = nav.offsetWidth;
      placePill(nav, pillRef.current, shownRef.current, false);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  function handleClick(event: React.MouseEvent<HTMLAnchorElement>, target: PageId) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    markSoftNavigation();
    if (target !== current) setPending({ from: current, to: target });
  }

  // O mês atual é o padrão: não precisa ir na URL.
  const query = month && month !== currentMonthKey(todayDateValue()) ? `?month=${month}` : "";

  return (
    <nav
      ref={navRef}
      data-page-nav
      aria-label="Páginas"
      className={cn(PILL_TRACK, "flex-none")}
    >
      <span ref={pillRef} data-pill aria-hidden className={PILL_THUMB} />
      {PAGES.map(({ id, href, label, icon: Icon }) => (
        <Link
          key={id}
          href={`${href}${query}`}
          // Baixa a outra página antes do clique (no `next dev` não há prefetch; em produção, há).
          prefetch
          onClick={(event) => handleClick(event, id)}
          data-page={id}
          aria-current={id === current ? "page" : undefined}
          aria-label={label}
          title={label}
          className={cn(
            PILL_OPTION,
            "px-3 md:px-3.5 lg:px-[18px]",
            id === shown ? PILL_OPTION_SELECTED : PILL_OPTION_IDLE
          )}
        >
          <Icon className="relative h-4 w-4 flex-none" aria-hidden />
          <span className="relative hidden md:inline">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
