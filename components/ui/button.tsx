import * as React from "react";

import { cn } from "@/lib/utils";

type ButtonVariant = "primary" | "ink" | "soft" | "outline" | "ghost" | "danger";
type ButtonSize = "lg" | "md" | "sm" | "icon";

const variantClasses: Record<ButtonVariant, string> = {
  primary: "bg-lime text-on-lime hover:brightness-95 active:scale-[0.98]",
  ink: "bg-ink text-on-ink hover:opacity-90 active:scale-[0.98]",
  soft: "bg-raised text-ink hover:brightness-95 active:scale-[0.98]",
  outline: "bg-transparent text-ink ring-1 ring-inset ring-line hover:bg-raised active:scale-[0.98]",
  ghost: "bg-transparent text-muted hover:bg-ink/5 hover:text-ink active:scale-[0.98]",
  danger: "bg-transparent text-bad ring-1 ring-inset ring-bad/35 hover:bg-bad hover:text-on-ink active:scale-[0.98]",
};

const sizeClasses: Record<ButtonSize, string> = {
  lg: "h-12 px-6 text-[13px]",
  md: "h-11 px-[18px] text-[13px]",
  sm: "h-9 px-3.5 text-[12.5px]",
  icon: "h-11 w-11 flex-none",
};

interface ButtonProps extends React.ComponentProps<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

function Button({ className, variant = "primary", size = "md", type = "button", ...props }: ButtonProps) {
  return (
    <button
      type={type}
      data-variant={variant}
      className={cn(
        // O ícone ao lado de um texto sobe 1px: as letras (maiúscula + minúsculas) pesam acima da linha do meio, e o ícone, centrado na caixa, parecia mais baixo.
        "inline-flex cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-full font-medium transition-[background-color,color,box-shadow,filter,transform,opacity] disabled:pointer-events-none disabled:opacity-50 [&>svg:not(:only-child)]:-translate-y-px",
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    />
  );
}

export { Button };
