import Link from "next/link";
import { Landmark, Wallet } from "lucide-react";

import { openMonthKey, todayDateValue } from "@/lib/month";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

const PAGES = [
  { id: "dashboard", href: "/", label: "Painel", icon: Wallet },
  { id: "investments", href: "/investments", label: "Investimentos", icon: Landmark },
] as const;

export type PageId = (typeof PAGES)[number]["id"];

interface PageNavProps {
  current: PageId;
  /** O mês na tela, que a outra página mantém. */
  month?: MonthKey;
}

/** As páginas do app. Abaixo de 768px, só os ícones. */
export function PageNav({ current, month }: PageNavProps) {
  // O mês das contas em aberto é o padrão: não precisa ir na URL.
  const query = month && month !== openMonthKey(todayDateValue()) ? `?month=${month}` : "";

  return (
    <nav aria-label="Páginas" className="flex flex-none gap-1 rounded-full border border-line p-[3px]">
      {PAGES.map(({ id, href, label, icon: Icon }) => {
        const selected = id === current;
        return (
          <Link
            key={id}
            href={`${href}${query}`}
            aria-current={selected ? "page" : undefined}
            aria-label={label}
            title={label}
            className={cn(
              "flex h-9 min-w-11 items-center justify-center gap-2 rounded-full px-3 text-[13px] font-medium transition-colors md:px-3.5",
              // A área de toque passa um pouco do botão desenhado, até os 44px.
              "relative after:absolute after:inset-x-0 after:-inset-y-1",
              selected ? "bg-lime-soft text-ink ring-1 ring-inset ring-lime-line" : "text-muted hover:text-ink"
            )}
          >
            <Icon className="h-[18px] w-[18px] flex-none" aria-hidden />
            <span className="hidden md:inline">{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
