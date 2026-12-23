"use client";

import { memo, useMemo } from "react";
import { TriangleAlert, ShieldAlert } from "lucide-react";

import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/card-title";
import { capitalize, cn } from "@/lib/utils";
import type { AllocationCheck, OutdatedPrices } from "@/types/asset";
import type { ReserveCheck } from "@/types/overview";

import { spellCount } from "./asset-format";
import { describeInside, describeOutdated, getRulerRows, RulerLine } from "./limits-ruler";

function describeTitle(outside: number, isLoading: boolean): string {
  if (isLoading) return "Conferindo os preços";
  if (outside === 0) return "Todos os limites no lugar";
  return `${capitalize(spellCount(outside))} ${outside === 1 ? "limite fora do lugar" : "limites fora do lugar"}`;
}

interface LimitsCardProps {
  /** Já calculados pela página, sobre o patrimônio de hoje (ativos mais o guardado a CDI). */
  checks: AllocationCheck[];
  /** O piso da reserva em meses de gasto; `null` sem gastos fixos. */
  reserveCheck: ReserveCheck | null;
  outdated: OutdatedPrices;
  /** Primeira busca das cotações em andamento: o veredito ainda pode mudar. */
  isLoadingQuotes: boolean;
  className?: string;
}

/**
 * Os limites pessoais da carteira (piso da reserva, teto de ações e de FIIs, piso de internacionais, teto por ativo e
 * de cripto), cada um com onde a carteira está hoje.
 */
export const LimitsCard = memo(function LimitsCard({
  checks,
  reserveCheck,
  outdated,
  isLoadingQuotes,
  className,
}: LimitsCardProps) {
  const rows = useMemo(() => getRulerRows(checks, reserveCheck), [checks, reserveCheck]);
  const inside = useMemo(() => describeInside(checks, reserveCheck), [checks, reserveCheck]);
  const warnings = describeOutdated(outdated, isLoadingQuotes);

  return (
    <Card id="limites" className={cn("@container flex flex-col gap-[18px]", className)}>
      <CardTitle
        icon={ShieldAlert}
        title={describeTitle(rows.length, isLoadingQuotes)}
        subtitle={rows.length > 0 ? "O traço no meio é o limite que você escolheu. A parte verde é onde o ponto deveria estar." : undefined}
      />

      {warnings.length > 0 && (
        <div role="note" className="flex items-start gap-2 rounded-2xl bg-sunken px-4 py-3 text-[12.5px] text-muted">
          <TriangleAlert className="mt-0.5 h-3.5 w-3.5 flex-none text-bad" aria-hidden />
          <div className="flex min-w-0 flex-col gap-1">
            {warnings.map((warning) => (
              <p key={warning}>{warning}</p>
            ))}
          </div>
        </div>
      )}

      {rows.length > 0 && (
        <ul>
          {rows.map((row) => (
            <RulerLine key={row.id} row={row} />
          ))}
        </ul>
      )}

      {inside && <p className="mt-auto text-[13px] text-muted">{inside}</p>}
    </Card>
  );
});
