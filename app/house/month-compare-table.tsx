"use client";

import { monthName } from "@/lib/month";
import { capitalize, cn } from "@/lib/utils";
import type { ComparisonTable, TableCell } from "@/services/house-compare.service";
import type { MonthKey } from "@/types/month";

/** Sem "R$" para as colunas caberem no celular. */
const plain = (value: number) => value.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function Value({ cell }: { cell: TableCell }) {
  if (cell === "pending") return <>a lançar</>;
  if (cell === null) return <span aria-label="não existia">—</span>;
  return <>{plain(cell)}</>;
}

/** A diferença com sinal; gastar mais em âmbar, menos em verde (o sinal diz sozinho). */
function Difference({ value }: { value: number | null }) {
  if (value === null) return <span aria-label="sem comparação">—</span>;
  if (value === 0) return <span className="text-muted">igual</span>;
  return (
    <span className={value > 0 ? "text-bad" : "text-good"}>
      {value > 0 ? "+" : "−"}
      {plain(Math.abs(value))}
    </span>
  );
}

interface MonthCompareTableProps {
  table: ComparisonTable;
  months: MonthKey[];
}

/**
 * Cada linha da casa mês a mês. A coluna da diferença fica depois do segundo mês, que é o que ela compara com o
 * primeiro. No celular, com três meses, o mais antigo sai para as colunas caberem (a diferença continua).
 */
export function MonthCompareTable({ table, months }: MonthCompareTableProps) {
  const hasThree = months.length > 2;
  // O mês mais antigo de três some no celular; o último da lista é o da tela, em destaque.
  const columnClass = (index: number) =>
    cn(
      "money py-3 pl-2 text-right whitespace-nowrap",
      hasThree && index === 0 && "hidden @lg:table-cell",
      index === months.length - 1 ? "font-bold text-ink" : "text-muted"
    );
  const difference = months.length > 1;

  const cells = (values: TableCell[], change: number | null) =>
    values.flatMap((cell, index) => [
      <td key={months[index]} className={columnClass(index)}>
        <Value cell={cell} />
      </td>,
      ...(difference && index === 1
        ? [
            <td key="difference" className="money py-3 pl-2 text-right font-bold whitespace-nowrap text-ink">
              <Difference value={change} />
            </td>,
          ]
        : []),
    ]);

  return (
    <table className="w-full border-collapse text-[13px] @lg:text-[15px]">
      <thead>
        <tr className="text-[12.5px] text-muted @lg:text-[13px]">
          <th scope="col" className="pb-2.5 text-left font-normal">
            Em reais
          </th>
          {months.flatMap((month, index) => [
            <th
              key={month}
              scope="col"
              className={cn("pb-2.5 pl-2 text-right font-normal", hasThree && index === 0 && "hidden @lg:table-cell")}
            >
              <span className="hidden @lg:inline">{capitalize(monthName(month))}</span>
              <span className="@lg:hidden">{capitalize(monthName(month)).slice(0, 3)}</span>
            </th>,
            ...(difference && index === 1
              ? [
                  <th key="difference" scope="col" className="pb-2.5 pl-2 text-right font-normal">
                    <span className="hidden @lg:inline">Diferença</span>
                    <abbr title="Diferença" className="no-underline @lg:hidden">
                      Dif.
                    </abbr>
                  </th>,
                ]
              : []),
          ])}
        </tr>
      </thead>
      <tbody>
        {table.rows.map((row) => (
          <tr key={row.id} className="border-t border-line">
            <th scope="row" className="py-3 text-left font-semibold text-ink">
              {row.name}
            </th>
            {cells(row.cells, row.difference)}
          </tr>
        ))}
      </tbody>
      <tfoot>
        <tr className="border-t-2 border-ink font-bold text-ink">
          <th scope="row" className="py-3 text-left">
            Total da casa
          </th>
          {cells(table.totals, table.totalDifference)}
        </tr>
        <tr className="border-t border-line font-semibold text-ink">
          <th scope="row" className="py-3 text-left font-semibold">
            Cada um
          </th>
          {cells(table.shares, table.shareDifference)}
        </tr>
      </tfoot>
    </table>
  );
}
