import { CalendarCheck, ChartColumnIncreasing, CircleAlert, Target, Wallet, type LucideIcon } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { CycleEarnings } from "@/types/income";

function Stat({ icon: Icon, label, children }: { icon: LucideIcon; label: string; children: React.ReactNode }) {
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

/** Os números do ciclo do mês na tela, numa faixa só. */
export function StatsStrip({ earnings, className }: { earnings: CycleEarnings; className?: string }) {
  const { days, total, workedDays, average, plan } = earnings;
  const openDays = days.filter((day) => day.amount === null && day.planned > 0).length;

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
        </Stat>
      </dl>
    </Card>
  );
}
