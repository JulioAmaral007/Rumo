import Link from "next/link";
import { LogOut } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { PageNav, type PageId } from "@/components/layout/page-nav";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { MonthKey } from "@/types/month";

interface HeaderProps {
  current: PageId;
  /** O mês na tela, que a navegação mantém. */
  month?: MonthKey;
  children?: React.ReactNode;
}

/** Marca à esquerda; à direita, as páginas, a ação da página (`children`), o tema e a saída. */
export function Header({ current, month, children }: HeaderProps) {
  return (
    <header className="flex items-center justify-between gap-2 sm:gap-4 pb-4 pt-3.5 sm:pb-6 sm:pt-[clamp(16px,3vw,36px)]">
      <Link href="/" className="flex flex-none items-center gap-2.5 rounded-md">
        <Logo />
        <span className="display text-[28px] leading-none text-ink">rumo</span>
      </Link>
      <div className="flex items-center gap-2 sm:gap-2.5">
        <PageNav current={current} month={month} />
        {children}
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
