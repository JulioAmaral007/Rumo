import * as React from "react";

import { cn } from "@/lib/utils";

/** Superfície das seções: plana, sem contorno (o fundo da página já a separa) e com cantos bem arredondados. */
function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      data-slot="card"
      className={cn("animate-rise scroll-mt-3 rounded-[24px] bg-surface px-[18px] py-[22px] sm:rounded-[28px] sm:p-7 xl:p-8", className)}
      {...props}
    />
  );
}

export { Card };
