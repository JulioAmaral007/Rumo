"use client";

import { useState } from "react";
import { toast } from "sonner";

import { resetCycleAction } from "@/actions/pay-cycle.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { monthLabel, todayDateValue } from "@/lib/month";
import { capitalize } from "@/lib/utils";
import { getPayCycle, getPayMonth } from "@/services/pay-cycle.service";
import type { PayCycleRules } from "@/types/income";
import type { MonthKey } from "@/types/month";

import { ClosingDayForm } from "./closing-day-form";
import { CycleDatesForm } from "./cycle-dates-form";
import { cycleRange, monthOptions } from "./cycle-labels";
import { SettingsBlock } from "./settings-section";

/** O dia padrão do fechamento e os ciclos com datas próprias. */
export function PayCycleSettings({ payCycle }: { payCycle: PayCycleRules }) {
  // A janela só abre no navegador: a data de hoje pode ser lida ao montar.
  const [currentMonth] = useState(() => getPayMonth(todayDateValue(), payCycle));
  const [month, setMonth] = useState<MonthKey>(currentMonth);
  const customMonths = Object.keys(payCycle.ends).sort();
  // Muda junto com as regras (outro aparelho, backup): os formulários recomeçam dos valores novos.
  const version = JSON.stringify(payCycle);

  async function reset(target: MonthKey) {
    const result = await resetCycleAction(target);
    if (result.error) toast.error(result.error);
    else toast.success("Ciclo de volta ao dia padrão.");
  }

  return (
    <div className="grid grid-cols-1 items-start gap-3 @2xl:grid-cols-2">
      <SettingsBlock title="Dia do fechamento" description="Vale para todos os ciclos a partir do mês escolhido.">
        <div className="@container w-full">
          <ClosingDayForm key={version} payCycle={payCycle} currentMonth={currentMonth} />
        </div>
      </SettingsBlock>
      <SettingsBlock title="Um ciclo específico" description="Muda o início e o fim de um mês só.">
        <div className="@container flex w-full flex-col gap-4">
          <FormField label="Ciclo de" htmlFor="cycle-month">
            <Select
              id="cycle-month"
              value={month}
              options={monthOptions(currentMonth, 12, 12)}
              onChange={setMonth}
            />
          </FormField>
          <CycleDatesForm key={`${month}:${version}`} payCycle={payCycle} month={month} />
          {customMonths.length > 0 && (
            <ul className="flex flex-col gap-2 border-t border-line pt-3">
              {customMonths.map((custom) => (
                <li key={custom} className="flex flex-wrap items-center justify-between gap-2 text-[13.5px]">
                  <span>
                    <strong className="font-semibold">{capitalize(monthLabel(custom))}</strong>
                    <span className="text-muted"> · {cycleRange(getPayCycle(custom, payCycle))}</span>
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => reset(custom)}
                    aria-label={`Voltar ${monthLabel(custom)} ao dia padrão`}
                  >
                    Voltar ao padrão
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </SettingsBlock>
    </div>
  );
}
