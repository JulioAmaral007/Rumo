import { useTweenedNumber } from "@/components/ui/use-tweened-number";
import { formatCurrencyBRL, round2 } from "@/lib/utils";

interface BigMoneyProps {
  value: number;
  /** Sem a contagem até o novo valor: para leituras que acompanham o dedo ou o mouse. */
  instant?: boolean;
}

/** O número grande de um valor em reais: o "R$" e os centavos ficam menores. */
export function BigMoney({ value, instant = false }: BigMoneyProps) {
  const shown = round2(useTweenedNumber(value, !instant));
  const text = formatCurrencyBRL(shown);
  // "-R$ 1.234,56" → sinal, inteiro e centavos.
  const sign = shown < 0 ? "−" : "";
  const [integer, cents] = text.replace(/^[^\d]+/, "").split(",");

  return (
    <>
      {/* O leitor de tela recebe o valor final, não os pedaços nem a contagem. */}
      <span className="sr-only">{formatCurrencyBRL(value)}</span>
      <span aria-hidden className="whitespace-nowrap">
        {sign}
        <span className="mr-[0.25em] text-[max(0.32em,14px)] font-semibold tracking-normal text-muted">R$</span>
        {integer}
        <span className="text-[max(0.42em,14px)] font-bold tracking-normal text-muted">,{cents}</span>
      </span>
    </>
  );
}
