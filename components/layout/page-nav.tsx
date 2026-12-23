"use client";

import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChartColumn, Dumbbell, LayoutDashboard } from "lucide-react";

import { PILL_OPTION, PILL_OPTION_IDLE, PILL_OPTION_SELECTED, PILL_THUMB, PILL_TRACK } from "@/components/ui/pill-styles";
import { placePill } from "@/components/ui/place-pill";
import { currentMonthKey, isMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

const PAGES = [
  { id: "dashboard", href: "/home", label: "Painel", icon: LayoutDashboard },
  { id: "investments", href: "/investments", label: "Investimentos", icon: ChartColumn },
  { id: "workout", href: "/workout", label: "Treino", icon: Dumbbell },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

/** A página do menu a que um caminho pertence; `null` fora delas (o login, por exemplo). */
export function pageOf(pathname: string): PageId | null {
  if (pathname === "/home") return "dashboard";
  if (pathname === "/investments" || pathname.startsWith("/investments/")) return "investments";
  if (pathname === "/workout" || pathname.startsWith("/workout/")) return "workout";
  return null;
}

function findLink(nav: HTMLElement, page: PageId | null) {
  return page ? nav.querySelector<HTMLElement>(`[data-page="${page}"]`) : null;
}

/** Daqui em diante, trocar de página não refaz a entrada dos cards: a tela só troca de conteúdo. */
function markSoftNavigation() {
  document.documentElement.dataset.nav = "soft";
}

type PendingClick = { from: PageId | null; to: PageId } | null;

// O clique ainda sem página nova é um só para todos os menus (cabeçalho, flutuante e barra do celular): assim as
// pílulas andam juntas, e a que assume o lugar da outra já está no botão certo.
let pendingClick: PendingClick = null;
const pendingListeners = new Set<() => void>();

function setPendingClick(next: PendingClick) {
  if (next === pendingClick) return;
  pendingClick = next;
  pendingListeners.forEach((listener) => listener());
}

function subscribePendingClick(listener: () => void) {
  pendingListeners.add(listener);
  return () => {
    pendingListeners.delete(listener);
  };
}

interface PageNavProps {
  /** `null` fora das páginas do menu: nenhum botão fica marcado. */
  current: PageId | null;
  /** O mês na tela, que a outra página mantém. */
  month?: MonthKey;
  /** Ajustes do trilho, como tirar o fundo dentro da pílula de vidro do menu flutuante. */
  className?: string;
  /** A barra do celular: botões que dividem a largura, com o nome sempre embaixo do ícone. */
  isDock?: boolean;
}

/**
 * O menu de páginas com o mês da URL nos links. Fica num Suspense próprio de quem o usa: ler a URL não pode atrasar o
 * resto do cabeçalho.
 */
export function PageNavWithMonth(props: Omit<PageNavProps, "month">) {
  const raw = useSearchParams().get("month");
  return <PageNav {...props} month={raw && isMonthKey(raw) ? raw : undefined} />;
}

/**
 * As páginas do app. No cabeçalho (do `sm` para cima), abaixo de 768px só os ícones; no celular, a barra de baixo
 * (`isDock`). Vive no layout raiz, então continua montado entre as páginas: a pílula é um elemento só, que desliza de
 * um botão ao outro com uma transição de CSS.
 */
export function PageNav({ current, month, className, isDock = false }: PageNavProps) {
  const navRef = useRef<HTMLElement>(null);
  const pillRef = useRef<HTMLSpanElement>(null);
  // O clique move a pílula na hora, sem esperar a página nova chegar. Vale enquanto a página ainda é a de origem.
  const pending = useSyncExternalStore(subscribePendingClick, () => pendingClick, () => null);
  const shown = pending !== null && pending.from === current ? pending.to : current;
  const shownRef = useRef(shown);

  useLayoutEffect(() => {
    shownRef.current = shown;
    const nav = navRef.current;
    const pill = pillRef.current;
    if (!nav || !pill) return;
    // Antes da primeira medida, quem desenha a pílula é o próprio botão (ver `[data-page-nav]` em globals.css).
    placePill(pill, findLink(nav, shown), nav.dataset.ready !== undefined);
    nav.dataset.ready = "";
  }, [shown]);

  // A página chegou: o clique deixa de valer, senão o "voltar" do navegador marcaria o destino antigo.
  useEffect(() => {
    if (pendingClick && pendingClick.from !== current) setPendingClick(null);
  }, [current]);

  // A largura dos botões muda com a janela (abaixo de 768px só ficam os ícones) e quando a fonte chega.
  useEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    let width = nav.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (nav.offsetWidth === width || !pillRef.current) return;
      width = nav.offsetWidth;
      placePill(pillRef.current, findLink(nav, shownRef.current), false);
    });
    observer.observe(nav);
    return () => observer.disconnect();
  }, []);

  function handleClick(event: React.MouseEvent<HTMLAnchorElement>, target: PageId) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    markSoftNavigation();
    setPendingClick(target === current ? null : { from: current, to: target });
  }

  // O mês atual é o padrão: não precisa ir na URL.
  const query = month && month !== currentMonthKey(todayDateValue()) ? `?month=${month}` : "";

  return (
    <nav
      ref={navRef}
      data-page-nav
      aria-label="Páginas"
      className={cn(PILL_TRACK, "flex-none", className)}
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
            isDock ? "min-w-0 flex-1 flex-col gap-0.5 px-1 text-[11px] active:scale-[0.97]" : "px-3 md:px-3.5 lg:px-[18px]",
            id === shown ? PILL_OPTION_SELECTED : PILL_OPTION_IDLE,
            // Na barra translúcida o texto de apoio some sobre os cards escuros: vai em tinta cheia.
            isDock && id !== shown && "text-ink"
          )}
        >
          <Icon className={cn("relative flex-none", isDock ? "h-[18px] w-[18px]" : "h-4 w-4")} aria-hidden />
          <span className={cn("relative", !isDock && "hidden md:inline")}>{label}</span>
        </Link>
      ))}
    </nav>
  );
}
