import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";

interface StatCardProps {
  label: string;
  icon: LucideIcon;
  value: ReactNode;
  /** O complemento do valor, na mesma linha ("bruto"). */
  unit?: string;
  /** A linha de apoio embaixo do valor. */
  children?: ReactNode;
}

/** Um número num card próprio: rótulo, valor grande e o que o explica. A faixa de números de /investments e /workout. */
export function StatCard({ label, icon: Icon, value, unit, children }: StatCardProps) {
  return (
    <Card className="flex flex-col gap-2 rounded-[18px] px-5 py-4 sm:px-6 sm:py-5 xl:px-6 xl:py-5">
      <h3 className="flex items-center gap-2 text-[14px] text-muted">
        <Icon className="h-[18px] w-[18px] flex-none text-ink" strokeWidth={1.8} aria-hidden />
        {label}
      </h3>
      <p className="display text-[clamp(26px,2.4vw,30px)] leading-tight tracking-[-0.03em] text-ink">
        {value}
        {unit && <span className="ml-2 text-[14px] font-medium tracking-normal text-muted">{unit}</span>}
      </p>
      <div className="text-[13px] text-muted">{children}</div>
    </Card>
  );
}
