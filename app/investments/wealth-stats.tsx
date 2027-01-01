import { Wallet } from "lucide-react";

import { BigMoney } from "@/components/ui/big-money";
import { cn } from "@/lib/utils";

import { formatShareExact } from "./asset-format";
import { formatMonths } from "./island-info";

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex min-w-0 flex-col-reverse gap-0.5">
      <dt className="text-[14px] leading-tight text-muted">{label}</dt>
      <dd className="money text-[clamp(19px,5.4vw,24px)] leading-tight font-bold tracking-[-0.035em] text-ink">{value}</dd>
    </div>
  );
}

interface WealthStatsProps {
  total: number;
  /** O total já conta com o aporte em experiência. */
  isSimulated: boolean;
  reserveShare: number;
  /** Quantos meses de contas a reserva guarda; `null` sem contas a medir. */
  reserveMonths: number | null;
  className?: string;
  ref?: React.Ref<HTMLElement>;
}

/** Quanto há hoje e o quanto disso é reserva, sobre o mapa. */
export function WealthStats(props: WealthStatsProps) {
  const { total, isSimulated, reserveShare, reserveMonths, className, ref } = props;
  return (
    <section ref={ref} aria-label="Patrimônio" className={cn("@container animate-rise rounded-[24px] bg-surface px-[18px] py-5 shadow-float sm:px-7", className)}>
      <div className="grid grid-cols-2 items-end gap-x-6 gap-y-4 @2xl:grid-cols-[1.7fr_0.8fr_1fr]">
        <div className="col-span-2 flex flex-col gap-1.5 @2xl:col-span-1">
          <h2 className="flex items-center gap-2 text-[14px] font-medium text-muted">
            <Wallet className="h-[18px] w-[18px] flex-none" strokeWidth={2} aria-hidden />
            {isSimulated ? "Patrimônio com o aporte" : "Patrimônio hoje"}
          </h2>
          <p className="display text-[clamp(42px,3.4vw,52px)] leading-none tracking-[-0.05em] text-ink">
            <BigMoney value={total} />
          </p>
        </div>
        <dl className="contents">
          <Stat value={formatShareExact(reserveShare)} label="na reserva" />
          {reserveMonths !== null && <Stat value={formatMonths(reserveMonths)} label="de contas guardado" />}
        </dl>
      </div>
    </section>
  );
}
