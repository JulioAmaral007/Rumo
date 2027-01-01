/**
 * O fundo do mapa: de uma borda à outra da janela. Sobe além do alto da página (o que passa não rola), para o cabeçalho
 * e o mês ficarem sobre ele em qualquer largura, e se desfaz logo acima dos cards.
 */
export const MAP_LAYER_CLASS =
  "absolute -top-72 -bottom-10 left-1/2 -z-10 w-screen -translate-x-1/2 bg-map-street [mask-image:linear-gradient(to_bottom,black_calc(100%-6rem),transparent)]";

/**
 * Onde ficam os cards sobre o mapa, no topo da casa. Celular: o mapa livre em cima e os cards um embaixo do outro.
 * Tablet: o lançamento à esquerda e os outros à direita, abaixo do mapa. A partir do `lg`, o lançamento à esquerda e o
 * mapa livre à direita, entre quem já pagou (em cima) e quanto cada um paga (embaixo), na altura da janela.
 */
export const MAP_GRID_CLASS =
  "grid grid-cols-1 gap-3 pt-3 sm:gap-5 sm:pt-5 md:grid-cols-2 md:grid-rows-[auto_auto_1fr] " +
  "lg:min-h-[clamp(40rem,calc(100svh-11.5rem),58rem)] lg:grid-cols-[23.25rem_minmax(0,1fr)] lg:grid-rows-[auto_minmax(16rem,1fr)_auto] xl:grid-cols-[25.5rem_minmax(0,1fr)] " +
  // No `xl` o pé acaba na mesma altura do painel.
  "xl:min-h-[clamp(40rem,calc(100svh-10.75rem),50.75rem)] xl:pt-3";

export const MAP_FREE_CLASS = "h-[19rem] sm:h-[24rem] md:col-span-2 lg:col-span-1 lg:col-start-2 lg:row-start-2 lg:h-auto";
export const MAP_ENTRY_CLASS =
  "min-w-0 md:col-start-1 md:row-span-2 md:row-start-2 lg:row-span-3 lg:row-start-1 lg:self-start";
export const MAP_PEOPLE_CLASS = "min-w-0 md:col-start-2 md:row-start-2 lg:row-start-1 lg:justify-self-end";
export const MAP_SHARE_CLASS = "min-w-0 md:col-start-2 md:row-start-3 md:self-start lg:self-end";
