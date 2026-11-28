import * as React from "react";

import { cn } from "@/lib/utils";

/** Superfície das seções: plana, borda fina e cantos quase retos. */
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn("scroll-mt-3 rounded-lg border border-line bg-surface p-3.5 sm:p-4", className)}
      {...props}
    />
  );
}

/** Rótulo "// título" seguido de uma linha até as ações; texto de apoio embaixo. */
function CardHeader({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("mb-3", className)}>
      <div className="flex min-h-7 flex-wrap items-center gap-x-2.5 gap-y-2">
        <h2 className="font-mono text-[11.5px] lowercase text-muted">
          <span aria-hidden>{"// "}</span>
          {title}
        </h2>
        <span className="h-px min-w-6 flex-1 bg-line" aria-hidden />
        {children && <div className="flex flex-none flex-wrap items-center gap-2">{children}</div>}
      </div>
      {subtitle && <p className="mt-1 text-[12.5px] text-muted">{subtitle}</p>}
    </div>
  );
}

export { Card, CardHeader };
