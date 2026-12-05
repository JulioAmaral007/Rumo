"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { Dumbbell, Landmark, Wallet } from "lucide-react";

import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

const PAGES = [
  { id: "dashboard", href: "/", label: "Painel", icon: Wallet },
  { id: "investments", href: "/investments", label: "Investimentos", icon: Landmark },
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
      className="relative flex flex-none gap-1 rounded-full border border-line p-[3px]"
    >
      <span
        ref={pillRef}
        data-pill
        aria-hidden
        className="absolute inset-y-[3px] left-0 w-0 rounded-full bg-lime-soft ring-1 ring-inset ring-lime-line transition-[transform,width,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
      />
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
            "relative flex h-9 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-[13px] font-medium transition-colors duration-[420ms] md:px-3.5",
            // A área de toque passa um pouco do botão desenhado, até os 44px.
            "after:absolute after:inset-x-0 after:-inset-y-1",
            id === shown ? "text-ink" : "text-muted hover:text-ink"
          )}
        >
          <Icon className="relative h-[18px] w-[18px] flex-none" aria-hidden />
          <span className="relative hidden md:inline">{label}</span>
        </Link>
      ))}
    </nav>
  );
}
