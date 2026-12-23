"use client";

import { useState } from "react";

import { ToggleCheck } from "@/components/ui/toggle-check";
import { cn } from "@/lib/utils";

import { EXAMPLE_BILLS } from "./landing-data";
import { PANEL, PANEL_TITLE, SectionHead, WRAP, formatWhole } from "./landing-ui";
import { ProjectionChart } from "./projection-chart";

/** As contas do mês de exemplo para marcar, ao lado dos próximos 12 meses. */
export function MonthsSection() {
  const [paid, setPaid] = useState<boolean[]>(() => EXAMPLE_BILLS.map((bill) => bill.isPaid));
  const paidCount = paid.filter(Boolean).length;
  const missing = EXAMPLE_BILLS.reduce((sum, bill, index) => sum + (paid[index] ? 0 : bill.value), 0);

  return (
    <section className={WRAP}>
      <SectionHead
        id="painel"
        title="Contas, parcelas e os próximos 12 meses."
        lead="Marque o que já pagou e veja em que mês cada parcela sai do caminho."
      />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <ProjectionChart />
        <div className={cn(PANEL, "flex flex-col gap-[18px]")}>
          <div className="flex flex-col gap-1.5">
            <h3 className={PANEL_TITLE}>
              {paidCount} de {EXAMPLE_BILLS.length} contas pagas
            </h3>
            <span className="text-[15px] text-muted">{missing > 0 ? `Faltam ${formatWhole(missing)}` : "Tudo pago"}</span>
          </div>
          <ul className="m-0 mt-auto flex list-none flex-col p-0">
            {EXAMPLE_BILLS.map((bill, index) => (
              <li key={bill.name} className="flex min-h-[50px] items-center gap-3 border-t border-line">
                <ToggleCheck
                  checked={paid[index] ?? false}
                  onClick={() => setPaid((current) => current.map((value, item) => (item === index ? !value : value)))}
                  aria-label={`${bill.name}, paga`}
                />
                <span className={cn("flex-1 text-[15px] font-medium", paid[index] && "text-faint")}>{bill.name}</span>
                <span className={cn("money text-[15px] font-bold", paid[index] && "text-faint")}>{formatWhole(bill.value)}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
