import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "../_dashboard/month-switcher";

interface InvestmentsHeaderProps {
  month: MonthKey;
  /** O mês do calendário, o padrão do app. */
  currentMonth: MonthKey;
  onMonthChange: (month: MonthKey) => void;
  /** A cotação mais nova ("07/12, 18:00"); `null` sem nenhuma datada. */
  reference: string | null;
  /** As consultas à brapi gastas hoje e o que o dia permite. */
  usage: { used: number; limit: number } | null;
  isLoadingQuotes: boolean;
  className?: string;
}

/** De onde vêm as cotações: o horário da mais nova e quanto da cota do dia já foi. */
function QuoteSource({ reference, usage, isLoadingQuotes }: Pick<InvestmentsHeaderProps, "reference" | "usage" | "isLoadingQuotes">) {
  if (!isLoadingQuotes && !reference && !usage) return null;

  return (
    <p role="status" className="text-[14px] text-muted">
      {isLoadingQuotes ? (
        <span className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando cotações…
        </span>
      ) : (
        <>
          {reference ? `Cotações de ${reference.replace(", ", " às ")}, pela brapi` : "Cotações pela brapi"}
          {usage && <span className="money">{` · ${usage.used} de ${usage.limit} consultas hoje`}</span>}
        </>
      )}
    </p>
  );
}

/** O topo da página: o mês escolhido (o único seletor, que os cards seguem) e a origem das cotações. */
export function InvestmentsHeader({
  month,
  currentMonth,
  onMonthChange,
  reference,
  usage,
  isLoadingQuotes,
  className,
}: InvestmentsHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-x-6 gap-y-3.5", className)}>
      <div className="flex flex-wrap items-center gap-3">
        <MonthSwitcher month={month} onMonthChange={onMonthChange} />
        {month !== currentMonth && (
          <Button size="sm" variant="soft" onClick={() => onMonthChange(currentMonth)}>
            Mês atual
          </Button>
        )}
      </div>
      <QuoteSource reference={reference} usage={usage} isLoadingQuotes={isLoadingQuotes} />
    </div>
  );
}
