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

/**
 * Título do card, com o complemento (ou as ações) na outra ponta; texto de apoio embaixo.
 * `variant="panel"` é o título do painel (redesenho de dezembro de 2026): maior, em tinta cheia e semibold, com o
 * complemento em `muted`. O padrão continua o de antes, para as páginas que ainda não adotaram.
 */
function CardHeader({
  title,
  icon: Icon,
  aside,
  subtitle,
  children,
  variant = "default",
  className,
}: {
  title: string;
  icon: LucideIcon;
  /** Complemento curto do título: de qual mês, o que o card mostra. */
  aside?: React.ReactNode;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  variant?: "default" | "panel";
  className?: string;
}) {
  const isPanel = variant === "panel";

  return (
    <div className={cn(isPanel ? "mb-5" : "mb-4", className)}>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5">
        <div
          className={cn(
            "flex min-w-0 flex-auto flex-wrap justify-between gap-x-3.5 gap-y-1",
            isPanel ? "items-baseline" : "items-center"
          )}
        >
          <h2
            className={cn(
              "flex items-center",
              isPanel
                ? // Entre 1024 e 1279px os cards vão de três em três: 17px para o título caber numa linha.
                  "gap-3 text-[18px] font-semibold tracking-[-0.01em] text-ink sm:text-[20px] lg:text-[17px] xl:text-[20px]"
                : "gap-2.5 text-[15px] font-medium text-muted"
            )}
          >
            <Icon
              className={cn("flex-none text-ink", isPanel ? "h-5 w-5" : "h-[18px] w-[18px]")}
              strokeWidth={isPanel ? 2 : 1.8}
              aria-hidden
            />
            {title}
          </h2>
          {aside && <p className={cn("text-[13px]", isPanel ? "text-muted" : "text-faint")}>{aside}</p>}
        </div>
        {children && <div className="flex flex-none flex-wrap items-center gap-2">{children}</div>}
      </div>
      {subtitle && <p className={cn("text-[13px] text-muted", isPanel ? "mt-2 sm:text-[14px]" : "mt-1.5")}>{subtitle}</p>}
    </div>
  );
}

export { Card, CardHeader };
