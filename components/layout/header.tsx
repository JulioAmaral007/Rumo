"use client";

import { Suspense, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Plus } from "lucide-react";

import { AccountMenu } from "@/components/layout/account-menu";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { useCanOpenHouse } from "@/components/layout/use-can-open-house";
import { FloatingPageNav } from "@/components/layout/floating-page-nav";
import { Logo } from "@/components/layout/logo";
import { PageNav, PageNavWithMonth, pageOf } from "@/components/layout/page-nav";
import { Button } from "@/components/ui/button";
import { AUTH_PATHS, HOME_BY_MODE } from "@/lib/app-mode";
import { cn } from "@/lib/utils";

import { usePageChromeValue } from "./page-chrome";

/**
 * O botão de adicionar da página atual, em todas as telas (no celular, o menu de páginas está na barra de baixo, então
 * há lugar para ele aqui). Abaixo de 1024px o texto encurta para "Novo", para o cabeçalho caber; o `title` diz o que a
 * página adiciona.
 *
 * Ele nunca sai da tela: na primeira visita a uma página há um instante sem ação registrada, e sumir e voltar fazia o
 * cabeçalho piscar. Nesse instante fica desativado, com a mesma cara.
 */
function AddButton() {
  const chrome = usePageChromeValue();
  return (
    <Button
      variant="ink"
      className="px-4 font-semibold disabled:opacity-100 sm:px-5"
      onClick={chrome?.onAdd}
      disabled={!chrome}
      title={chrome?.addLabel}
    >
      <Plus className="h-4 w-4" strokeWidth={2.2} />
      {chrome?.shortLabel && <span className="min-[400px]:hidden">{chrome.shortLabel}</span>}
      <span className={cn(chrome?.shortLabel && "max-[399px]:hidden")}>
        {chrome?.buttonLabel ?? (
          <>
            Novo<span className="hidden lg:inline"> lançamento</span>
          </>
        )}
      </span>
    </Button>
  );
}

/**
 * Marca à esquerda, as páginas no meio e, à direita, adicionar e a conta. Fica no layout raiz, montado uma vez: trocar
 * de página não o redesenha, e a pílula do menu desliza no mesmo elemento.
 */
export function AppHeader() {
  const pathname = usePathname();
  const headerRef = useRef<HTMLElement>(null);
  const canOpenHouse = useCanOpenHouse();
  // O login, o cadastro e o onboarding cobrem a janela inteira e têm a própria marca.
  if (AUTH_PATHS.includes(pathname)) return null;
  const current = pageOf(pathname);
  // A casa é uma página só: sem menu de páginas.
  const isHouse = pathname === HOME_BY_MODE.house;
  // Nestas páginas o cabeçalho fica sobre um mapa: a marca ganha a mesma pílula dos botões, e tudo flutua.
  const isOnMap = isHouse || pathname === HOME_BY_MODE.personal || pathname === "/investments";

  return (
    // Do `sm` para cima, três colunas, a do meio no tamanho do menu e as laterais iguais: o menu fica no centro da
    // página, e não no meio do que sobra entre a marca e os botões (que têm larguras diferentes). Se a lateral não
    // couber, ela cresce. No celular o menu está na barra de baixo: só a marca e os botões.
    <header
      ref={headerRef}
      className={cn(
        "grid grid-cols-[1fr_auto] items-center gap-2 pb-4 pt-3.5 sm:gap-4 sm:pb-6 sm:pt-5",
        !isHouse && "sm:grid-cols-[1fr_auto_1fr]"
      )}
    >
      {/* Na casa aberta pela conta pessoal, a marca volta para o painel dela. */}
      <Link href={isHouse && !canOpenHouse ? HOME_BY_MODE.house : HOME_BY_MODE.personal} aria-label="Rumo, início" className={cn(
          "flex min-h-11 flex-none items-center gap-2.5 justify-self-start rounded-md",
          isOnMap && "rounded-full bg-surface pr-4 pl-2 shadow-float"
        )}>
        <Logo className="h-[30px] w-[30px]" />
        <span className="text-[20px] font-bold leading-none tracking-[-0.03em] text-ink">rumo</span>
      </Link>
      {!isHouse && (
        <Suspense fallback={<PageNav current={current} className="max-sm:hidden" />}>
          <PageNavWithMonth current={current} className="max-sm:hidden" />
        </Suspense>
      )}
      <div className={cn("flex flex-none items-center gap-2.5 justify-self-end", isOnMap && "[&>button]:shadow-float")}>
        <AddButton />
        <ThemeToggle />
        <AccountMenu />
      </div>
      {/* Fixo na janela: onde fica no JSX não muda o lugar, só vem depois do cabeçalho. */}
      {!isHouse && (
        <FloatingPageNav anchorRef={headerRef}>
          <Suspense fallback={null}>
            <PageNavWithMonth current={current} />
          </Suspense>
        </FloatingPageNav>
      )}
    </header>
  );
}
