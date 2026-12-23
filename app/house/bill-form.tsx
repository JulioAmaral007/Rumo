"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";

import { saveBillAction, stopBillAction } from "@/actions/house.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Select } from "@/components/ui/select";
import { monthName } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";
import { getBillValue } from "@/services/house-summary.service";
import type { BillFlow, HouseBill } from "@/types/house";
import type { MonthKey } from "@/types/month";

const FLOW_OPTIONS = [
  { value: "expense", label: "Conta" },
  { value: "income", label: "Entrada" },
] as const;

const KIND_OPTIONS = [
  { value: "fixed", label: "Repete igual" },
  { value: "variable", label: "Muda todo mês" },
] as const;

interface BillFormProps {
  month: MonthKey;
  bills: HouseBill[];
  /** Presente ao editar. */
  bill?: HouseBill;
  onClose: () => void;
}

/** Criar ou editar uma conta (ou entrada) da casa. */
export function BillForm({ month, bills, bill, onClose }: BillFormProps) {
  const current = bill ? getBillValue(bill, month) : null;
  const [flow, setFlow] = useState<BillFlow>(bill?.flow ?? "expense");
  const [kind, setKind] = useState<"fixed" | "variable">(bill?.isVariable ? "variable" : "fixed");
  const [name, setName] = useState(bill?.name ?? "");
  const [value, setValue] = useState(current ? String(Math.round(current * 100)) : "");
  const [parentId, setParentId] = useState(bill?.parentId ?? "");
  const [scope, setScope] = useState<"forward" | "month">("forward");
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);

  const hasChildren = bill !== undefined && bills.some((item) => item.parentId === bill.id);
  // Um item só entra numa conta que não é item de outra, e uma conta com itens não vira item.
  const parents = bills.filter((item) => item.flow === "expense" && item.parentId === null && item.id !== bill?.id);
  const canHaveParent = flow === "expense" && !hasChildren && parents.length > 0;

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setIsSaving(true);
    const result = await saveBillAction({
      id: bill?.id,
      flow,
      name,
      parentId: canHaveParent && parentId ? parentId : null,
      isVariable: kind === "variable",
      month,
      amount: parseCurrencyInput(value),
      scope,
    });
    setIsSaving(false);
    if (result.error) setError(result.error);
    else onClose();
  }

  async function handleRemove() {
    if (!bill) return;
    const confirmed = await confirmAction({
      title: `Remover ${bill.name} a partir de ${monthName(month)}?`,
      description: "Os meses anteriores continuam como estão. Os itens dela saem junto.",
      confirmLabel: "Remover",
      tone: "danger",
    });
    if (!confirmed) return;
    const result = await stopBillAction(bill.id, month);
    if (result.error) toast.error(result.error);
    else onClose();
  }

  return (
    <form onSubmit={(event) => void handleSubmit(event)} noValidate className="flex flex-col gap-4">
      {!bill && <SegmentedControl aria-label="Tipo" options={FLOW_OPTIONS} value={flow} onChange={setFlow} stretch />}
      <FormField label="Nome" htmlFor="bill-name" error={error}>
        <Input id="bill-name" value={name} maxLength={60} autoFocus={!bill} autoComplete="off" onChange={(event) => setName(event.target.value)} />
      </FormField>
      {!hasChildren && (
        <>
          <SegmentedControl aria-label="Valor" options={KIND_OPTIONS} value={kind} onChange={setKind} stretch />
          <FormField label={`Valor em ${monthName(month)}`} htmlFor="bill-amount">
            <CurrencyInput id="bill-amount" value={value} onValueChange={setValue} className="money font-semibold" />
          </FormField>
          {bill && kind === "fixed" && (
            <SegmentedControl
              aria-label="Onde vale o valor"
              options={[
                { value: "forward", label: "Deste mês em diante" },
                { value: "month", label: `Só em ${monthName(month)}` },
              ]}
              value={scope}
              onChange={setScope}
              stretch
            />
          )}
        </>
      )}
      {hasChildren && <p className="text-[12.5px] text-muted">O valor desta conta é a soma dos itens dela.</p>}
      {canHaveParent && (
        <FormField label="Faz parte de" htmlFor="bill-parent">
          <Select
            id="bill-parent"
            value={parentId}
            onChange={setParentId}
            options={[{ value: "", label: "Nenhuma (conta própria)" }, ...parents.map((item) => ({ value: item.id, label: item.name }))]}
          />
        </FormField>
      )}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {bill && (
          <Button variant="danger" onClick={() => void handleRemove()} className="mr-auto">
            <Trash2 className="h-4 w-4" aria-hidden /> Remover a partir de {monthName(month)}
          </Button>
        )}
        <Button type="submit" size="lg" disabled={isSaving} className="max-sm:w-full">
          Salvar
        </Button>
      </div>
    </form>
  );
}
