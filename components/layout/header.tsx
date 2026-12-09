"use client";

import { Suspense, useRef } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";

import { AccountMenu } from "@/components/layout/account-menu";
import { FloatingPageNav } from "@/components/layout/floating-page-nav";
import { Logo } from "@/components/layout/logo";
import { PageNav, type PageId } from "@/components/layout/page-nav";
import { Button } from "@/components/ui/button";
import { isMonthKey } from "@/lib/month";

import { usePageChromeValue } from "./page-chrome";

function pageOf(pathname: string): PageId | null {
  if (pathname === "/") return "dashboard";
  if (pathname === "/investments" || pathname.startsWith("/investments/")) return "investments";
  if (pathname === "/workout" || pathname.startsWith("/workout/")) return "workout";
  return null;
}

/** O menu com o mês da URL nos links. Fica num Suspense próprio: ler a URL não pode atrasar o resto do cabeçalho. */
function PageNavWithMonth({ current, className }: { current: PageId | null; className?: string }) {
  const raw = useSearchParams().get("month");
  return <PageNav current={current} month={raw && isMonthKey(raw) ? raw : undefined} className={className} />;
}

/**
 * O botão de adicionar da página atual. No celular quem age é a barra inferior. Abaixo de 1024px o texto encurta para
 * "Novo", para o cabeçalho caber; o `title` diz o que a página adiciona.
 *
 * Ele nunca sai da tela: na primeira visita a uma página há um instante sem ação registrada, e sumir e voltar fazia o
 * cabeçalho piscar. Nesse instante fica desativado, com a mesma cara.
 */
function AddButton() {
  const chrome = usePageChromeValue();
  return (
    <Button
      className="hidden px-5 font-semibold disabled:opacity-100 sm:inline-flex"
      onClick={chrome?.onAdd}
      disabled={!chrome}
      title={chrome?.addLabel}
    >
      <Plus className="h-4 w-4" strokeWidth={2.2} />
      <span>
        Novo<span className="hidden lg:inline"> lançamento</span>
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
  // O login cobre a janela inteira e tem a própria marca.
  if (pathname === "/login") return null;
  const current = pageOf(pathname);

  return (
    // Três colunas, a do meio no tamanho do menu e as laterais iguais: o menu fica no centro da página, e não no meio do
    // que sobra entre a marca e os botões (que têm larguras diferentes). Se a lateral não couber, ela cresce.
    <header
      ref={headerRef}
      className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 pb-4 pt-3.5 sm:gap-4 sm:pb-6 sm:pt-5"
    >
      <Link href="/" aria-label="Rumo, início" className="flex min-h-11 flex-none items-center gap-2.5 justify-self-start rounded-md">
        <Logo className="h-[30px] w-[30px]" />
        <span className="text-[24px] font-bold leading-none tracking-[-0.03em] text-ink">rumo</span>
      </Link>
      <Suspense fallback={<PageNav current={current} />}>
        <PageNavWithMonth current={current} />
      </Suspense>
      <div className="flex flex-none items-center gap-2.5 justify-self-end">
        <AddButton />
        <AccountMenu />
      </div>
      {/* Fixo na janela: onde fica no JSX não muda o lugar, só vem depois do cabeçalho. */}
      <FloatingPageNav anchorRef={headerRef}>
        <Suspense fallback={null}>
          <PageNavWithMonth current={current} className="border-transparent bg-transparent" />
        </Suspense>
      </FloatingPageNav>
    </header>
  );
}
