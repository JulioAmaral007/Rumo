import { CalendarClock, ChartColumnIncreasing, Coins, Landmark, TrendingUp } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { cn, round2 } from "@/lib/utils";

import { Stat } from "../_dashboard/stats-strip";

interface InvestmentsStatsProps {
  /** Sem dinheiro guardado ou sem ativos, os números dele ficam de fora, em vez de zerados. */
  hasSavings: boolean;
  hasAssets: boolean;
  /** Guardado a CDI no mês escolhido. */
  saved: number;
  /** O rendimento do guardado no mês, bruto. */
  monthYield: number;
  /** Proventos do mês: recebidos e a receber. */
  monthDividends: number;
  /** Proventos recebidos nos 12 meses até o escolhido. */
  yearDividends: number;
  /** O que o dinheiro rende no mês (guardado sem o IR e proventos). */
  passive: number;
  workDays: number;
  className?: string;
}

/** Os números do mês na tela, numa faixa só, como a do painel. */
export function InvestmentsStats(props: InvestmentsStatsProps) {
  const { hasSavings, hasAssets, saved, monthYield, monthDividends, yearDividends, passive, workDays } = props;

  return (
    <Card aria-label="Números do mês" className={cn("py-5 sm:px-8", props.className)}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        {hasSavings && (
          <>
            <Stat icon={Landmark} label="Guardado no mês">
              <BigMoney value={saved} />
            </Stat>
            <Stat icon={TrendingUp} label="Rende, bruto">
              <BigMoney value={monthYield} />
            </Stat>
          </>
        )}
        {hasAssets && (
          <>
            <Stat icon={Coins} label="Proventos no mês">
              <BigMoney value={monthDividends} />
            </Stat>
            <Stat icon={ChartColumnIncreasing} label="Em 12 meses">
              <BigMoney value={yearDividends} />
            </Stat>
          </>
        )}
        <Stat icon={CalendarClock} label="Rende por dia útil">
          {workDays > 0 ? <BigMoney value={round2(passive / workDays)} /> : "—"}
        </Stat>
      </dl>
    </Card>
  );
}
