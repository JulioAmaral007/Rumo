"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Plus } from "lucide-react";

import { AccountMenu } from "@/components/layout/account-menu";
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
function PageNavWithMonth({ current }: { current: PageId | null }) {
  const raw = useSearchParams().get("month");
  return <PageNav current={current} month={raw && isMonthKey(raw) ? raw : undefined} />;
}

/**
 * Os botões de ação da página atual: a que ela mais repete (se tiver) e a de adicionar. No celular quem age é a barra
 * inferior. A ação rápida perde o texto abaixo de 1024px, para o cabeçalho caber.
 */
function PageActions() {
  const chrome = usePageChromeValue();
  if (!chrome) return null;
  const quick = chrome.quickAction;
  return (
    <>
      {quick && (
        <Button
          variant="outline"
          onClick={quick.onClick}
          aria-label={quick.label}
          title={quick.label}
          className="hidden sm:inline-flex max-lg:w-11 max-lg:px-0"
        >
          <quick.icon className="h-[18px] w-[18px]" />
          <span className="hidden lg:inline">{quick.label}</span>
        </Button>
      )}
      <Button className="hidden sm:inline-flex" onClick={chrome.onAdd} aria-label={chrome.addLabel}>
        <Plus className="h-[18px] w-[18px]" /> Novo
      </Button>
    </>
  );
}

/**
 * Marca à esquerda; à direita, as páginas, a ação da página, o tema e a saída. Fica no layout raiz, montado uma vez:
 * trocar de página não o redesenha, e a pílula do menu desliza no mesmo elemento.
 */
export function AppHeader() {
  const pathname = usePathname();
  // O login cobre a janela inteira e tem a própria marca.
  if (pathname === "/login") return null;
  const current = pageOf(pathname);

  return (
    <header className="flex items-center justify-between gap-2 sm:gap-4 pb-4 pt-3.5 sm:pb-6 sm:pt-[clamp(16px,3vw,36px)]">
      <Link href="/" className="flex flex-none items-center gap-2.5 rounded-md">
        <Logo />
        <span className="display text-[28px] leading-none text-ink">rumo</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-2.5">
        <Suspense fallback={<PageNav current={current} />}>
          <PageNavWithMonth current={current} />
        </Suspense>
        <PageActions />
        <AccountMenu />
      </div>
    </header>
  );
}
