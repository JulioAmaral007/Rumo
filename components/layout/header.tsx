import Link from "next/link";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";

export function Header() {
  return (
    <header className="border-b border-line">
      <div className="mx-auto flex max-w-[1840px] items-center justify-between gap-3 px-3 py-2 sm:px-6 lg:px-10">
        <Link href="/" className="flex flex-none items-center gap-2 rounded-md">
          <Logo className="h-6 w-6" />
          <span className="font-display text-[18px] font-bold tracking-[-0.03em] text-ink">rumo</span>
        </Link>
        <ThemeToggle />
      </div>
    </header>
  );
}
