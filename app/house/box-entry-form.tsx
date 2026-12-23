"use client";

import { useState } from "react";

import { addBoxEntryAction } from "@/actions/house.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { monthName } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";
import type { HouseBox } from "@/types/house";
import type { MonthKey } from "@/types/month";

const DIRECTION_OPTIONS = [
  { value: "in", label: "Guardar" },
  { value: "out", label: "Retirar" },
] as const;

interface BoxEntryFormProps {
  month: MonthKey;
  today: string;
  boxes: HouseBox[];
  onClose: () => void;
}

/** Guardar numa caixinha (entra nas contas do mês) ou retirar dela (não entra). */
export function BoxEntryForm({ month, today, boxes, onClose }: BoxEntryFormProps) {
  const [boxId, setBoxId] = useState(boxes[0]?.id ?? "");
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | undefined>();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const amount = parseCurrencyInput(value);
    const result = await addBoxEntryAction({ boxId, month, date: today, amount: direction === "in" ? amount : -amount });
    if (result.error) setError(result.error);
    else onClose();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <SegmentedControl aria-label="Movimento" options={DIRECTION_OPTIONS} value={direction} onChange={setDirection} stretch />
      <FormField label="Caixinha" htmlFor="entry-box">
        <Select id="entry-box" value={boxId} onChange={setBoxId} options={boxes.map((box) => ({ value: box.id, label: box.name }))} />
      </FormField>
      <FormField label="Valor" htmlFor="entry-amount" error={error}>
        <CurrencyInput id="entry-amount" autoFocus value={value} onValueChange={setValue} className="money font-semibold" />
      </FormField>
      <p className="text-[12.5px] text-muted">
        {direction === "in"
          ? `Entra nas contas da casa de ${monthName(month)} e é dividido por dois.`
          : "Sai do saldo da caixinha e não mexe nas contas do mês."}
      </p>
      <Button type="submit" size="lg">
        {direction === "in" ? "Guardar" : "Retirar"}
      </Button>
    </form>
  );
}
