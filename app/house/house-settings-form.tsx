"use client";

import { useState } from "react";

import { saveHouseRulesAction } from "@/actions/house.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { parseCurrencyInput } from "@/lib/utils";
import type { HouseSettings } from "@/types/house";

const toDigits = (amount: number) => String(Math.round(amount * 100));

const MONEY_FIELDS = [
  { key: "market", label: "Meta de mercado" },
  { key: "meat", label: "Meta de carne" },
  { key: "fuel", label: "Meta de gasolina" },
  { key: "installment", label: "Meta de parcelas" },
] as const;

interface HouseSettingsFormProps {
  settings: HouseSettings;
  onDone: () => void;
}

/** Quem divide a casa e as metas do cartão (a comida da semana sai de mercado + carne). */
export function HouseSettingsForm({ settings, onDone }: HouseSettingsFormProps) {
  const [first, setFirst] = useState(settings.people[0]);
  const [second, setSecond] = useState(settings.people[1]);
  const [money, setMoney] = useState({
    market: toDigits(settings.goals.market),
    meat: toDigits(settings.goals.meat),
    fuel: toDigits(settings.goals.fuel),
    installment: toDigits(settings.weeklyLimit),
  });
  const [error, setError] = useState<string | undefined>();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = await saveHouseRulesAction({
      people: [first, second],
      goals: {
        market: parseCurrencyInput(money.market),
        meat: parseCurrencyInput(money.meat),
        fuel: parseCurrencyInput(money.fuel),
      },
      // A meta de parcelas usa o campo do antigo limite semanal (ver `HouseSettings`).
      weeklyLimit: parseCurrencyInput(money.installment),
    });
    setError(result.error);
    if (!result.error) onDone();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 @md:grid-cols-2">
        <FormField label="Primeira pessoa" htmlFor="house-person-a">
          <Input id="house-person-a" value={first} maxLength={30} onChange={(event) => setFirst(event.target.value)} />
        </FormField>
        <FormField label="Segunda pessoa" htmlFor="house-person-b">
          <Input id="house-person-b" value={second} maxLength={30} onChange={(event) => setSecond(event.target.value)} />
        </FormField>
        {MONEY_FIELDS.map((field) => (
          <FormField key={field.key} label={field.label} htmlFor={`house-${field.key}`}>
            <CurrencyInput
              id={`house-${field.key}`}
              value={money[field.key]}
              onValueChange={(value) => setMoney((current) => ({ ...current, [field.key]: value }))}
              className="money font-semibold"
            />
          </FormField>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="@md:self-end">
        Salvar
      </Button>
    </form>
  );
}
