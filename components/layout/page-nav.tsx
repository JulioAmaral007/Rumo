"use client";

import { useLayoutEffect, useRef } from "react";
import Link from "next/link";
import { Landmark, Wallet } from "lucide-react";

import { currentMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

const PAGES = [
  { id: "dashboard", href: "/", label: "Painel", icon: Wallet },
  { id: "investments", href: "/investments", label: "Investimentos", icon: Landmark },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

/** O tempo da pílula indo de um botão ao outro. */
const SLIDE = "420ms cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * A página que estava na tela antes desta, nesta sessão. Cada página desenha o próprio menu, então ele nasce de
 * novo a cada troca; guardar isto fora do React é o que deixa o novo menu saber de onde a pílula veio.
 */
let previousPage: PageId | null = null;

/** A página para onde a pílula já deslizou no clique, antes de a nova chegar: ao chegar, ela não desliza de novo. */
let slidTo: PageId | null = null;

interface PageNavProps {
  current: PageId;
  /** O mês na tela, que a outra página mantém. */
  month?: MonthKey;
}

/** As páginas do app. Abaixo de 768px, só os ícones. */
export function PageNav({ current, month }: PageNavProps) {
  const navRef = useRef<HTMLElement>(null);

  // A pílula já nasce no botão da página atual; aqui ela é posta onde estava o botão da anterior e solta,
  // para deslizar até o lugar. Mexe direto no elemento (sem estado) e antes da pintura, então não pisca.
  useLayoutEffect(() => {
    const from = previousPage;
    previousPage = current;
    const alreadySlid = slidTo === current;
    slidTo = null;
    const nav = navRef.current;
    if (!nav || alreadySlid || from === null || from === current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const pill = nav.querySelector<HTMLElement>("[data-pill]");
    const toLink = nav.querySelector<HTMLElement>(`[data-page="${current}"]`);
    const fromLink = nav.querySelector<HTMLElement>(`[data-page="${from}"]`);
    if (!pill || !toLink || !fromLink) return;

    const start = fromLink.getBoundingClientRect();
    const end = toLink.getBoundingClientRect();

    // O texto troca de cor junto com a pílula: o que ela deixa apaga, o que ela alcança acende.
    fromLink.style.color = "var(--ink)";
    toLink.style.color = "var(--muted)";
    pill.style.transition = "none";
    pill.style.right = "auto";
    pill.style.left = `${start.left - end.left}px`;
    pill.style.width = `${start.width}px`;
    void pill.offsetWidth; // fixa o ponto de partida antes de soltar

    pill.style.transition = `left ${SLIDE}, width ${SLIDE}`;
    pill.style.left = "0px";
    pill.style.width = `${end.width}px`;
    fromLink.style.color = "";
    toLink.style.color = "";

    // Volta ao desenho normal (a pílula acompanha o botão se a janela mudar de tamanho). Sem cancelar ao
    // desmontar: no modo estrito o efeito roda duas vezes e a segunda não acha de onde vir.
    window.setTimeout(() => {
      pill.style.cssText = "";
    }, 500);
  }, [current]);

  // A resposta é imediata: a pílula começa a deslizar no clique, sem esperar a página nova chegar do servidor.
  function handleClick(event: React.MouseEvent<HTMLAnchorElement>, target: PageId) {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }
    // Daqui em diante, trocar de página não refaz a entrada dos cards: a tela só troca de conteúdo.
    document.documentElement.dataset.nav = "soft";

    const nav = navRef.current;
    if (!nav || target === current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const pill = nav.querySelector<HTMLElement>("[data-pill]");
    const fromLink = nav.querySelector<HTMLElement>(`[data-page="${current}"]`);
    const toLink = nav.querySelector<HTMLElement>(`[data-page="${target}"]`);
    if (!pill || !fromLink || !toLink) return;

    const from = fromLink.getBoundingClientRect();
    const to = toLink.getBoundingClientRect();
    pill.style.right = "auto";
    pill.style.transition = `left ${SLIDE}, width ${SLIDE}`;
    pill.style.left = `${to.left - from.left}px`;
    pill.style.width = `${to.width}px`;
    fromLink.style.color = "var(--muted)";
    toLink.style.color = "var(--ink)";
    slidTo = target;
  }

  // O mês atual é o padrão: não precisa ir na URL.
  const query = month && month !== currentMonthKey(todayDateValue()) ? `?month=${month}` : "";

  return (
    <nav ref={navRef} aria-label="Páginas" className="flex flex-none gap-1 rounded-full border border-line p-[3px]">
      {PAGES.map(({ id, href, label, icon: Icon }) => {
        const selected = id === current;
        return (
          <Link
            key={id}
            href={`${href}${query}`}
            // Baixa a outra página antes do clique (no `next dev` não há prefetch; em produção, há).
            prefetch
            onClick={(event) => handleClick(event, id)}
            data-page={id}
            aria-current={selected ? "page" : undefined}
            aria-label={label}
            title={label}
            className={cn(
              "relative flex h-9 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-[13px] font-medium transition-colors md:px-3.5",
              // A área de toque passa um pouco do botão desenhado, até os 44px.
              "after:absolute after:inset-x-0 after:-inset-y-1",
              selected ? "text-ink" : "text-muted hover:text-ink"
            )}
          >
            {selected && (
              <span
                data-pill
                aria-hidden
                className="absolute inset-y-0 left-0 w-full rounded-full bg-lime-soft ring-1 ring-inset ring-lime-line"
              />
            )}
            <Icon className="relative h-[18px] w-[18px] flex-none" aria-hidden />
            <span className="relative hidden md:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
