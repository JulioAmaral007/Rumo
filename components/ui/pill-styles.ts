/**
 * O padrão das pílulas de escolha (o menu de páginas, o `SegmentedControl` e a barra do celular): trilho claro com
 * contorno, opções de 44px e a escolhida em tinta cheia. Mudou aqui, mudou em todas; a pílula desenhada antes de o
 * JavaScript medir os botões está em `globals.css` e precisa acompanhar.
 */
export const PILL_TRACK = "relative flex gap-1 rounded-full border border-line bg-surface p-1";

/** A pílula escura, um elemento só que desliza entre as opções (posição e largura são medidas por quem a usa). */
export const PILL_THUMB =
  "absolute inset-y-1 left-0 w-0 rounded-full bg-ink transition-[transform,width,opacity] duration-[420ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

// O peso da letra é o mesmo escolhida ou não: se mudasse, a largura mudaria e a pílula pularia em vez de deslizar.
export const PILL_OPTION =
  "relative flex h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-full text-[14px] font-medium transition-colors duration-[420ms]";

export const PILL_OPTION_SELECTED = "text-on-ink";
export const PILL_OPTION_IDLE = "text-muted hover:text-ink";
