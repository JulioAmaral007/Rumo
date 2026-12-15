import { BigMoney } from "@/components/ui/big-money";
import { cn, formatCurrencyBRL } from "@/lib/utils";
import type {
  PriceCeilingAsset,
  PriceCeilingMethod,
  PriceCeilingMethodId,
  PriceCeilingResult,
} from "@/services/price-ceiling.service";

const percentFormat = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

function formatPercent(fraction: number): string {
  return `${percentFormat.format(Math.abs(fraction) * 100)}%`;
}

/** O nome e a fórmula de cada método, para quem não os conhece. */
const METHOD_TEXT: Record<PriceCeilingMethodId, { name: string; formula: string }> = {
  bazin: { name: "Preço teto de Bazin", formula: "dividendos de 12 meses ÷ dividend yield mínimo" },
  graham: { name: "Preço justo de Graham", formula: "√(22,5 × LPA × VPA)" },
  gordon: { name: "Preço justo de Gordon", formula: "dividendo do próximo ano ÷ (retorno exigido − crescimento)" },
};

/** Margem e potencial em palavras (a cor só reforça): acima ou abaixo do valor, e quanto falta. */
function MarginLine({ method }: { method: PriceCeilingMethod }) {
  if (method.margin === null || method.upside === null) return null;
  const hasMargin = method.margin > 0;
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted">
      <span
        className={cn(
          "rounded-full px-2.5 py-0.5 text-[12px] font-semibold",
          hasMargin ? "bg-lime-soft text-good" : "bg-raised text-bad"
        )}
      >
        {hasMargin ? `Margem de ${formatPercent(method.margin)}` : `Sem margem · ${formatPercent(method.margin)} acima`}
      </span>
      {method.upside >= 0
        ? `A cotação pode subir ${formatPercent(method.upside)} até aqui.`
        : `A cotação teria de cair ${formatPercent(method.upside)} até aqui.`}
    </p>
  );
}

function MethodRow({ method, isLowest, showLowest }: { method: PriceCeilingMethod; isLowest: boolean; showLowest: boolean }) {
  const { name, formula } = METHOD_TEXT[method.id];
  return (
    <li className="flex flex-col gap-1.5 border-t border-line pt-3.5 first:border-t-0 first:pt-0">
      <div className="flex items-baseline justify-between gap-3">
        <h3 className="text-[15px] font-semibold text-ink">
          {name}
          {isLowest && showLowest && <span className="ml-2 text-[12px] font-medium text-muted">· o menor</span>}
        </h3>
        <p className="money text-[17px] font-semibold text-ink">
          {method.value === null ? "—" : formatCurrencyBRL(method.value)}
        </p>
      </div>
      <p className="text-[12.5px] text-faint">{formula}</p>
      {method.value === null ? <p className="text-[13px] text-muted">{method.missing}</p> : <MarginLine method={method} />}
    </li>
  );
}

/** A leitura do resultado: o menor valor entre os métodos, e cada método com a sua margem. */
export function PriceCeilingResults({
  result,
  hasPrice,
  asset,
}: {
  result: PriceCeilingResult;
  hasPrice: boolean;
  asset: PriceCeilingAsset;
}) {
  const { methods, lowest } = result;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <p className="text-[14px] text-muted">{asset === "fii" ? "Preço teto da cota (Bazin)" : "Menor valor entre os métodos"}</p>
        <p className="display text-[clamp(32px,3vw,40px)] leading-none tracking-[-0.035em] text-ink">
          {lowest && lowest.value !== null ? <BigMoney value={lowest.value} /> : "—"}
        </p>
        <p className="text-[13px] text-muted">
          {lowest
            ? hasPrice
              ? "Uma cotação abaixo disso tem margem de segurança em todos os métodos que deram resultado."
              : "Informe a cotação para ver a margem de segurança."
            : "Preencha os números de ao menos um método para ver o resultado."}
        </p>
      </div>
      <ul className="flex flex-col gap-3.5">
        {methods.map((method) => (
          <MethodRow key={method.id} method={method} isLowest={lowest?.id === method.id} showLowest={methods.length > 1} />
        ))}
      </ul>
    </div>
  );
}
