/** Peças que os gráficos dividem, para ficarem alinhados e com o mesmo comportamento. */
export function monthColumns(count: number): React.CSSProperties {
  return { gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))` };
}
