import type { BoardLayouts } from "@/lib/board";

/**
 * O topo do painel, sobre o mapa (`month-path.tsx`): tudo o que vem antes de "Para onde vai o salário". O fundo de baixo
 * deixa o mapa se desfazer antes do card das contas.
 */
export const MAP_SECTION_CLASS = "relative flex flex-col gap-3 pb-14 sm:gap-5 sm:pb-16";

/** O fundo sobe além do alto da página (o que passa não rola), para ficar atrás do cabeçalho. */
export const BACKDROP_RISE = 160;

/**
 * Do `xl` (1280px) para cima, os cards ficam em volta da rota: o mês e o ciclo no alto, o lançamento à esquerda e a
 * chegada embaixo. Abaixo disso, a janela do mapa vem depois do mês e os cards embaixo dela, em duas colunas a partir
 * de 800px. Em tela larga a seção tem a altura da janela, para a chegada aparecer sem rolar.
 */
export const MAP_GRID_CLASS =
  "grid grid-cols-1 items-start gap-3 sm:gap-5 min-[50rem]:grid-cols-2 min-[50rem]:max-xl:[&>:first-child]:col-span-2 " +
  "xl:min-h-[clamp(36rem,calc(100svh-7.5rem),57rem)] 2xl:min-h-[clamp(36rem,calc(100svh-7.5rem),54rem)] xl:grid-cols-[372px_minmax(0,1fr)_auto] xl:grid-rows-[auto_1fr_auto] xl:gap-5";

/** A janela livre do mapa; em tela larga ele já aparece entre os cards. */
export const MAP_VIEW_CLASS = "h-[380px] sm:h-[540px] min-[50rem]:col-span-2 xl:hidden";

/**
 * Os cards abaixo do mapa, em cada tamanho de tela (`lib/board.ts`). Cada card diz só o nome da sua área; o que não
 * existe (sem gastos) some e a grade se refaz. Do notebook para cima, as contas na largura toda e os próximos meses ao
 * lado da reserva e do atalho do treino.
 */
const WIDE_ROWS = ["bills:12", "forecast:8 reserve:4", "forecast:8 training:4"];

export const DASHBOARD_BOARD: BoardLayouts = {
  phone: ["bills", "forecast", "reserve", "training"],
  tablet: ["bills:2", "forecast:2", "reserve:1 training:1"],
  laptop: WIDE_ROWS,
  wide: WIDE_ROWS,
};
