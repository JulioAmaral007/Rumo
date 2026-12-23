import type { ReactNode } from "react";
import { ChevronDown, type LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface CollapsibleCardProps {
  id: string;
  icon: LucideIcon;
  title: string;
  /** O complemento do título, ao lado dele. */
  aside: string;
  className?: string;
  children: ReactNode;
  /** Fica sempre à vista quando o card está aberto, fora da área que rola (um aviso de saúde, por exemplo). */
  footer?: ReactNode;
}

/**
 * Um card que começa fechado: o texto de apoio (o sistema de treino, a lordose) é de consulta, não de uso diário, e
 * não precisa ocupar a página inteira. Usa `<details>`, que já cuida do teclado e do leitor de tela; o título imita
 * os títulos dos outros cards, com um ícone.
 */
export function CollapsibleCard({ id, icon: Icon, title, aside, className, children, footer }: CollapsibleCardProps) {
  return (
    <Card id={id} className={cn("@container self-start", className)}>
      <details className="group">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
          {/* O ícone fica fora da linha de base: dentro do título, o texto ao lado se alinharia à base do desenho. */}
          <span className="flex min-w-0 items-center gap-3">
            <Icon className="h-5 w-5 flex-none text-ink" strokeWidth={2} aria-hidden />
            <span className="flex min-w-0 flex-wrap items-baseline gap-x-3.5 gap-y-1">
              <h2 className="text-[16px] font-semibold tracking-[-0.01em] text-ink sm:text-[17px] lg:text-[15px] xl:text-[17px]">
                {title}
              </h2>
              <span className="text-[12.5px] text-muted">{aside}</span>
            </span>
          </span>
          <ChevronDown
            className="h-5 w-5 flex-none text-muted transition-transform group-open:rotate-180"
            aria-hidden
          />
        </summary>

        <div className="mt-5">
          <div className="scroll-pill lg:-mr-3 lg:max-h-[32rem] lg:overflow-y-auto lg:pr-3">{children}</div>
          {footer}
        </div>
      </details>
    </Card>
  );
}
