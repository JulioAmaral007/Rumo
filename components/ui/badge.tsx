import * as React from "react";

import { cn } from "@/lib/utils";

export type BadgeTone = "neutral" | "good" | "bad" | "ink";

const toneClasses: Record<BadgeTone, string> = {
  neutral: "border-line text-muted",
  good: "border-good/50 text-good",
  bad: "border-bad/50 text-bad",
  ink: "border-ink bg-ink text-on-ink",
};

interface BadgeProps extends React.ComponentProps<"span"> {
  tone?: BadgeTone;
}

function Badge({ className, tone = "neutral", ...props }: BadgeProps) {
  return (
    <span
      data-slot="badge"
      className={cn(
        "inline-flex h-7 items-center gap-1 whitespace-nowrap rounded-full border px-3 text-[12px] font-semibold",
        toneClasses[tone],
        className
      )}
      {...props}
    />
  );
}

export { Badge };
