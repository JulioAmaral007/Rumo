import { formatCurrencyBRL } from "@/lib/utils";

/** O número grande de um valor em reais: o "R$" e os centavos ficam menores. */
export function BigMoney({ value }: { value: number }) {
  const text = formatCurrencyBRL(value);
  // "-R$ 1.234,56" → sinal, inteiro e centavos.
  const sign = value < 0 ? "−" : "";
  const [integer, cents] = text.replace(/^[^\d]+/, "").split(",");

  return (
    <>
      {/* O leitor de tela recebe o valor inteiro, não os pedaços. */}
      <span className="sr-only">{text}</span>
      <span aria-hidden className="whitespace-nowrap">
        {sign}
        <span className="mr-[0.14em] text-[0.62em] font-medium tracking-normal text-muted">R$</span>
        {integer}
        <span className="text-[0.5em] font-medium tracking-normal text-faint">,{cents}</span>
      </span>
    </>
  );
}
