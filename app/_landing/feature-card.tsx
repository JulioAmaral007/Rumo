import { cn } from "@/lib/utils";

import { CARD } from "./landing-ui";

interface FeatureCardProps {
  area: string;
  question: string;
  title: string;
  aside?: React.ReactNode;
  /** O card lima da sobra: a pergunta deixa o verde e usa a cor do texto sobre lima. */
  isLime?: boolean;
  children: React.ReactNode;
}

/** A moldura de cada card: a pergunta em cima, o nome do card e o conteúdo. */
export function FeatureCard({ area, question, title, aside, isLime = false, children }: FeatureCardProps) {
  return (
    <div className={cn(CARD, "flex flex-col gap-4", isLime && "border-lime bg-lime text-on-lime")} style={{ gridArea: area }}>
      <div className="flex flex-col gap-1">
        <span className={cn("text-[13px] font-semibold", isLime ? "text-on-lime/75" : "text-good")}>{question}</span>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <strong className="text-[19px] tracking-[-0.01em]">{title}</strong>
          {aside && <span className="text-[13px] text-muted">{aside}</span>}
        </div>
      </div>
      {children}
    </div>
  );
}

interface LegendProps {
  color: string;
  label: string;
}

export function Legend({ color, label }: LegendProps) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={cn("h-2 w-2 rounded-[2px]", color)} />
      {label}
    </span>
  );
}
