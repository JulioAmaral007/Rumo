import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import type { MonthKey } from "@/types/month";

import { MonthSwitcher } from "../_dashboard/month-switcher";

export type InvestmentsTab = "portfolio" | "study";

interface InvestmentsHeaderProps {
  /** A aba aberta: a carteira (o que já se tem) ou o que se estuda comprar. */
  tab: InvestmentsTab;
  onTabChange: (tab: InvestmentsTab) => void;
  /** Quantas sugestões a pesquisa do mês traz (a bolinha ao lado de "Estudar"); 0 não mostra nada. */
  studyCount: number;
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
function QuotePill({ reference, usage, isLoadingQuotes }: Pick<InvestmentsHeaderProps, "reference" | "usage" | "isLoadingQuotes">) {
  if (!isLoadingQuotes && !reference && !usage) return null;

  return (
    <p
      role="status"
      className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-line bg-surface px-4 py-2.5 text-[13px] text-muted"
    >
      {isLoadingQuotes ? (
        <span className="flex items-center gap-2">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> Buscando cotações…
        </span>
      ) : (
        <>
          <span className="flex items-center gap-2.5">
            <span className="h-2 w-2 flex-none rounded-full bg-surplus" aria-hidden />
            {reference ? (
              <span>
                Cotações de <strong className="font-semibold text-ink">{reference}</strong> · brapi
              </span>
            ) : (
              <span>Cotações da brapi</span>
            )}
          </span>
          {usage && (
            <>
              <span className="hidden h-3.5 w-px bg-line sm:block" aria-hidden />
              <span className="money">
                {usage.used} de {usage.limit} consultas hoje
              </span>
            </>
          )}
        </>
      )}
    </p>
  );
}

/** O topo da página: o mês escolhido (o único seletor, que todos os cards seguem) e a origem das cotações. */
export function InvestmentsHeader({
  tab,
  onTabChange,
  studyCount,
  month,
  currentMonth,
  onMonthChange,
  reference,
  usage,
  isLoadingQuotes,
  className,
}: InvestmentsHeaderProps) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-6 gap-y-4", className)}>
      <div className="w-full min-w-0 sm:w-auto">
        <p className="eyebrow">Investimentos</p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-3 sm:justify-start">
          <MonthSwitcher month={month} onMonthChange={onMonthChange} compact />
          {month !== currentMonth && (
            <Button size="sm" onClick={() => onMonthChange(currentMonth)}>
              Mês atual
            </Button>
          )}
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedControl
          options={[
            { value: "portfolio", label: "Carteira" },
            {
              value: "study",
              label: (
                <span className="flex items-center gap-2">
                  Estudar
                  {studyCount > 0 && (
                    <span className="money rounded-full bg-lime-soft px-1.5 text-[11px] leading-5 text-good">{studyCount}</span>
                  )}
                </span>
              ),
            },
          ]}
          value={tab}
          onChange={onTabChange}
          aria-label="Parte da página"
        />
        {tab === "portfolio" && <QuotePill reference={reference} usage={usage} isLoadingQuotes={isLoadingQuotes} />}
      </div>
    </div>
  );
}
