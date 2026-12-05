import {
  CalendarCheck,
  ChartColumnIncreasing,
  CircleAlert,
  Target,
  TriangleAlert,
  Wallet,
  type LucideIcon,
} from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CycleEarnings } from "@/types/income";

export function Stat({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="flex items-center gap-2 text-[13px] text-muted sm:text-[14px]">
        <Icon className="h-4 w-4 flex-none" strokeWidth={1.8} aria-hidden />
        {label}
      </dt>
      <dd className="display mt-2 text-[clamp(22px,6.4vw,28px)] leading-tight text-ink">{children}</dd>
    </div>
  );
}

interface StatsStripProps {
  earnings: CycleEarnings;
  /** "YYYY-MM-DD" de hoje: separa os dias que já passaram sem lançamento dos que ainda vão chegar. */
  today: string;
  /** Leva ao formulário do dia que ficou sem lançamento. */
  onLogDay: (date: string) => void;
  className?: string;
}

/** Os números do ciclo do mês na tela, numa faixa só. */
export function StatsStrip({ earnings, today, onLogDay, className }: StatsStripProps) {
  const { total, workedDays, average, plan, openDays, pendingDays, days } = earnings;
  // O dia mais antigo que já passou sem lançamento: é por ele que se começa.
  const firstPending = pendingDays > 0 ? days.find((day) => day.amount === null && day.planned > 0 && day.date < today) : undefined;

  return (
    <Card aria-label="Números do ciclo" className={cn("py-5 sm:px-8", className)}>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-[repeat(auto-fit,minmax(150px,1fr))]">
        <Stat icon={Wallet} label="Já ganho">
          <BigMoney value={total} />
        </Stat>
        <Stat icon={CalendarCheck} label="Dias trabalhados">
          {workedDays}
        </Stat>
        <Stat icon={ChartColumnIncreasing} label="Média por dia">
          {workedDays > 0 ? <BigMoney value={average} /> : "—"}
        </Stat>
        <Stat icon={Target} label="Plano do ciclo">
          <BigMoney value={plan} />
        </Stat>
        <Stat icon={CircleAlert} label="Sem lançamento">
          {openDays}
          <span className="ml-1.5 text-[0.5em] font-medium tracking-normal text-faint">
            {openDays === 1 ? "dia útil" : "dias úteis"}
          </span>
          {/* Os dias que já passaram sem lançamento são os que se esquecem: ficam à vista, com o caminho até eles. */}
          {firstPending && (
            <button
              type="button"
              onClick={() => onLogDay(firstPending.date)}
              className="relative mt-1.5 flex cursor-pointer items-center gap-1.5 rounded-full text-left text-[13px] font-medium leading-tight tracking-normal text-bad after:absolute after:-inset-x-1 after:-inset-y-2.5 hover:underline"
            >
              <TriangleAlert className="h-3.5 w-3.5 flex-none" aria-hidden />
              {pendingDays} {pendingDays === 1 ? "já passou" : "já passaram"} · lançar
            </button>
          )}
        </Stat>
      </dl>
    </Card>
  );
}
