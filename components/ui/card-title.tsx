import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface CardTitleProps {
  /** O desenho ao lado do título, que diz de que é o card antes de a frase ser lida. */
  icon: LucideIcon;
  /** A frase que resume o card ("A reserva segura 1,5 mês"). */
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** O que fica na outra ponta: um número, um botão, um seletor. */
  aside?: React.ReactNode;
  className?: string;
}

/** O título dos cards: ícone e frase, com o texto de apoio embaixo e o complemento na outra ponta. */
export function CardTitle({ icon: Icon, title, subtitle, aside, className }: CardTitleProps) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-x-6 gap-y-3", className)}>
      <div className="flex min-w-0 flex-[1_1_15rem] flex-col gap-1.5">
        <h2 className="flex items-start gap-2.5 text-[19px] leading-[1.15] font-bold tracking-[-0.03em] text-ink sm:text-[22px]">
          {/* Na altura da primeira linha, mesmo quando a frase quebra. */}
          <Icon className="mt-[0.1em] h-5 w-5 flex-none" strokeWidth={2} aria-hidden />
          <span className="min-w-0 text-balance">{title}</span>
        </h2>
        {subtitle && <p className="text-[14px] text-muted sm:text-[15px]">{subtitle}</p>}
      </div>
      {aside}
    </div>
  );
}
