import * as React from "react";
import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

/** Superfície das seções: plana, borda fina e cantos bem arredondados. */
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn("animate-rise scroll-mt-3 rounded-[24px] border border-line bg-surface p-5 sm:p-6 xl:p-7", className)}
      {...props}
    />
  );
}

/** Título do card, com o complemento (ou as ações) na outra ponta; texto de apoio embaixo. */
function CardHeader({
  title,
  icon: Icon,
  aside,
  subtitle,
  children,
  className,
}: {
  title: string;
  icon: LucideIcon;
  /** Complemento curto do título: de qual mês, o que o card mostra. */
  aside?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div className="flex min-w-0 flex-auto flex-wrap items-center justify-between gap-x-3.5 gap-y-1">
          <h2 className="flex items-center gap-2.5 text-[15px] font-medium text-muted">
            <Icon className="h-[18px] w-[18px] flex-none text-ink" strokeWidth={1.8} aria-hidden />
            {title}
          </h2>
          {aside && <p className="text-[13px] text-faint">{aside}</p>}
        </div>
        {children && <div className="flex flex-none flex-wrap items-center gap-2">{children}</div>}
      </div>
      {subtitle && <p className="mt-1.5 text-[13px] text-muted">{subtitle}</p>}
    </div>
  );
}

export { Card, CardHeader };
