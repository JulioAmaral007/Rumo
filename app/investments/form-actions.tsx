import { Check } from "lucide-react";

import { Button } from "@/components/ui/button";

interface FormActionsProps {
  submitLabel: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  /** "Cancelar" ao criar, "Fechar" quando nada se perde ao sair. */
  cancelLabel?: string;
  /** O que fica à esquerda no desktop e, no celular, sob o botão principal (excluir, apagar). */
  leading?: React.ReactNode;
}

/**
 * O rodapé dos formulários de investimento, como o do gasto: no celular o botão principal ocupa a largura toda (o X do
 * topo já fecha); de `sm` em diante, "Cancelar" e o principal ficam à direita e o `leading` à esquerda.
 */
export function FormActions({ submitLabel, isSubmitting = false, onCancel, cancelLabel = "Cancelar", leading }: FormActionsProps) {
  return (
    <div className="mt-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end sm:gap-2.5">
      <Button type="button" variant="outline" size="lg" onClick={onCancel} className="hidden sm:inline-flex">
        {cancelLabel}
      </Button>
      <Button type="submit" size="lg" disabled={isSubmitting} className="max-sm:h-14 max-sm:w-full max-sm:text-[16px]">
        <Check className="h-[18px] w-[18px]" aria-hidden />
        {submitLabel}
      </Button>
      {leading && <div className="flex justify-center sm:order-first sm:mr-auto">{leading}</div>}
    </div>
  );
}
