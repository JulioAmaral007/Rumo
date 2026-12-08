import { cn, formatCurrencyBRL } from "@/lib/utils";

import { formatShareExact } from "./asset-format";

/**
 * As colunas da lista de ativos. Estreita, cada linha tem o nome à esquerda e o valor à direita; a partir de um card
 * largo (`@3xl`, container query do card) a linha vira tabela: ativo, quantidade × preço médio, valor, resultado e
 * a barrinha. Quem usa precisa estar dentro de um `@container`.
 */
const ROW_GRID =
  "grid items-center gap-x-4 grid-cols-[minmax(0,1fr)_auto] @3xl:grid-cols-[minmax(130px,1.3fr)_minmax(140px,1.3fr)_110px_140px_minmax(120px,1fr)]";

/** O botão de uma linha da lista: o card todo é a área de toque. */
export const ROW_BUTTON_CLASS = cn(
  ROW_GRID,
  "min-h-14 w-full cursor-pointer rounded-[14px] px-2 py-2.5 text-left transition-colors hover:bg-sunken @3xl:px-3"
);

/** Os títulos das colunas: só na tabela larga. */
export function TableHead() {
  return (
    <div
      aria-hidden
      className={cn(
        ROW_GRID,
        "hidden border-b border-line px-3 py-2.5 text-[12px] font-semibold uppercase tracking-[0.06em] text-muted @3xl:grid"
      )}
    >
      <span>Ativo</span>
      <span>Quantidade × preço médio</span>
      <span className="text-right">Valor hoje</span>
      <span className="text-right">Resultado</span>
      <span className="text-center">−50% · 0 · +50%</span>
    </div>
  );
}

interface GroupHeadingProps {
  /** A classe de cor do quadradinho (a mesma da régua do patrimônio). */
  color: string;
  name: string;
  /** A fatia do patrimônio todo (0,2 = 20%). */
  share: number;
  total: number;
}

/** O cabeçalho de uma classe: cor, nome, fatia do patrimônio e quanto vale. */
export function GroupHeading({ color, name, share, total }: GroupHeadingProps) {
  return (
    <h3 className="flex items-center gap-2 px-2 pt-1 pb-1.5 text-[13px] font-semibold text-muted @3xl:px-3">
      <span className={cn("h-2.5 w-2.5 flex-none rounded-[3px]", color)} aria-hidden />
      {/* Quebra em vez de cortar: "Fundos imobiliários" não cabe numa linha em todo card. */}
      <span className="min-w-0 flex-1 leading-tight">{name}</span>
      <span className="money flex-none font-medium">{formatShareExact(share)}</span>
      <span className="money min-w-[5.5rem] flex-none text-right text-ink">{formatCurrencyBRL(total)}</span>
    </h3>
  );
}
