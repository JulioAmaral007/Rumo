/**
 * Põe a pílula (`PILL_THUMB`) sob a opção escolhida; sem opção, ela some. Sem `animate`, vai direto (primeira medida,
 * janela mudando de tamanho).
 */
export function placePill(pill: HTMLElement, option: HTMLElement | null, animate: boolean): void {
  if (!animate) pill.style.transition = "none";
  pill.style.opacity = option ? "1" : "0";
  if (option) {
    // `offsetTop` não conta o `transform`: numa linha só a diferença é zero; em grade, leva a pílula à linha certa.
    pill.style.transform = `translate(${option.offsetLeft}px, ${option.offsetTop - pill.offsetTop}px)`;
    pill.style.width = `${option.offsetWidth}px`;
    pill.style.height = `${option.offsetHeight}px`;
  }
  if (!animate) {
    void pill.offsetWidth; // fixa a posição antes de devolver a transição
    pill.style.transition = "";
  }
}
