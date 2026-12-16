"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deleteBoxAction, saveBoxAction } from "@/actions/house.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { parseCurrencyInput } from "@/lib/utils";
import type { HouseBill, HouseBox } from "@/types/house";

const toDigits = (amount: number | null | undefined) => (amount ? String(Math.round(amount * 100)) : "");

interface BoxFormProps {
  bills: HouseBill[];
  /** Presente ao editar. */
  box?: HouseBox;
  onClose: () => void;
}

/** Criar ou editar uma caixinha. */
export function BoxForm({ bills, box, onClose }: BoxFormProps) {
  const [name, setName] = useState(box?.name ?? "");
  const [opening, setOpening] = useState(toDigits(box?.openingBalance));
  const [target, setTarget] = useState(toDigits(box?.target));
  const [coversBillId, setCoversBillId] = useState(box?.coversBillId ?? "");
  const [error, setError] = useState<string | undefined>();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const result = await saveBoxAction({
      id: box?.id,
      name,
      openingBalance: parseCurrencyInput(opening),
      target: parseCurrencyInput(target) || null,
      coversBillId: coversBillId || null,
    });
    if (result.error) setError(result.error);
    else onClose();
  }

  async function handleDelete() {
    if (!box) return;
    const confirmed = await confirmAction({
      title: `Excluir a caixinha ${box.name}?`,
      description: "O histórico do que foi guardado nela some, inclusive das contas dos meses passados.",
      confirmLabel: "Excluir",
      tone: "danger",
    });
    if (!confirmed) return;
    const result = await deleteBoxAction(box.id);
    if (result.error) toast.error(result.error);
    else onClose();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      <FormField label="Nome" htmlFor="box-name" error={error}>
        <Input id="box-name" value={name} maxLength={40} autoFocus={!box} autoComplete="off" onChange={(event) => setName(event.target.value)} />
      </FormField>
      <FormField label="Já guardado antes (não entra nas contas)" htmlFor="box-opening">
        <CurrencyInput id="box-opening" value={opening} onValueChange={setOpening} className="money" />
      </FormField>
      <FormField label="Meta (opcional)" htmlFor="box-target">
        <CurrencyInput id="box-target" value={target} onValueChange={setTarget} className="money" />
      </FormField>
      <FormField label="Cobre qual conta numa emergência? (opcional)" htmlFor="box-bill">
        <Select
          id="box-bill"
          value={coversBillId}
          onChange={setCoversBillId}
          options={[
            { value: "", label: "Nenhuma" },
            ...bills.filter((bill) => bill.flow === "expense").map((bill) => ({ value: bill.id, label: bill.name })),
          ]}
        />
      </FormField>
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {box && (
          <Button variant="danger" onClick={() => void handleDelete()} className="mr-auto">
            <Trash2 className="h-4 w-4" aria-hidden /> Excluir
          </Button>
        )}
        <Button type="submit" size="lg" className="max-sm:w-full">
          Salvar
        </Button>
      </div>
    </form>
  );
}
