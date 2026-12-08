import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

interface PanelHeaderProps {
  title: string;
  icon: LucideIcon;
  /** O complemento do título (o mês, o que o card mostra), na outra ponta. */
  aside?: ReactNode;
  /** Ações do card (um botão), depois do complemento. */
  children?: ReactNode;
  className?: string;
}

/** O título dos cards de `/investments`: ícone e nome grande à esquerda, o complemento ou um botão do outro lado. */
export function PanelHeader({ title, icon: Icon, aside, children, className }: PanelHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1.5", className)}>
      <h2 className="flex items-center gap-2.5 text-[20px] font-semibold tracking-[-0.01em] text-ink">
        <Icon className="h-5 w-5 flex-none" strokeWidth={1.8} aria-hidden />
        {title}
      </h2>
      {aside && <p className="text-[13px] text-muted">{aside}</p>}
      {children && <div className="flex flex-none items-center gap-2 self-center">{children}</div>}
    </div>
  );
}
