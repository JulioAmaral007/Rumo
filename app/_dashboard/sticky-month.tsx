"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { monthName, parseMonthKey, shiftMonth } from "@/lib/month";
import type { MonthKey } from "@/types/month";

interface StickyMonthProps {
  month: MonthKey;
  onMonthChange: (month: MonthKey) => void;
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/**
 * O seletor de mês do topo, de novo, numa pílula pequena que fica no alto da janela enquanto o título do mês já saiu
 * de vista: quem está lendo os gráficos lá embaixo troca de mês sem voltar ao topo. É o mesmo controle (as mesmas
 * setas, o mesmo `onMonthChange`); some quando o título volta à tela, então nunca há dois ao mesmo tempo.
 */
export function StickyMonth({ month, onMonthChange }: StickyMonthProps) {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const title = document.querySelector("[data-month-switcher]");
    if (!title) return;
    // Só quando o título saiu pelo alto: abaixo da janela ele ainda nem chegou.
    const observer = new IntersectionObserver(([entry]) => {
      setIsVisible(!entry.isIntersecting && entry.boundingClientRect.bottom < 0);
    });
    observer.observe(title);
    return () => observer.disconnect();
  }, []);

  if (!isVisible) return null;
  const { year } = parseMonthKey(month);

  return (
    <div
      role="group"
      aria-label="Mês"
      className="glass fixed inset-x-0 top-3 z-30 mx-auto flex w-fit animate-fade items-center gap-1 rounded-full p-0.5"
    >
      <Button variant="ghost" size="icon" onClick={() => onMonthChange(shiftMonth(month, -1))} aria-label="Mês anterior">
        <ChevronLeft className="h-5 w-5" />
      </Button>
      <span aria-live="polite" className="min-w-[8.5em] text-center text-[14px] font-semibold text-ink">
        {capitalize(monthName(month))} {year}
      </span>
      <Button variant="ghost" size="icon" onClick={() => onMonthChange(shiftMonth(month, 1))} aria-label="Próximo mês">
        <ChevronRight className="h-5 w-5" />
      </Button>
    </div>
  );
}
