"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LogOut, Plus } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { PageNav, type PageId } from "@/components/layout/page-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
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

/** O botão de adicionar da página atual. No celular quem adiciona é a barra inferior. */
function AddButton() {
  const chrome = usePageChromeValue();
  if (!chrome) return null;
  return (
    <Button className="hidden sm:inline-flex" onClick={chrome.onAdd} aria-label={chrome.addLabel}>
      <Plus className="h-[18px] w-[18px]" /> Novo
    </Button>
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
        <AddButton />
        <ThemeToggle />
        <form action="/auth/sign-out" method="post">
          <button
            type="submit"
            aria-label="Sair da conta"
            title="Sair"
            className="flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full border border-line text-ink transition-colors hover:bg-raised"
          >
            <LogOut className="h-[18px] w-[18px]" />
          </button>
        </form>
      </div>
    </header>
  );
}
