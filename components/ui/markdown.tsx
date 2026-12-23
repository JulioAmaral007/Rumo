import { memo, useMemo } from "react";

import { parseInline, parseMarkdown, type MarkdownBlock } from "@/lib/markdown";
import { cn } from "@/lib/utils";

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((span, index) => {
        // A posição é a identidade do pedaço: o texto só cresce no fim, os anteriores não mudam de lugar.
        const key = `${index}:${span.kind}`;
        if (span.kind === "strong") return <strong key={key} className="font-semibold text-ink">{span.text}</strong>;
        if (span.kind === "em") return <em key={key}>{span.text}</em>;
        if (span.kind === "code") {
          return <code key={key} className="rounded-md bg-raised px-1 py-0.5 text-[0.92em]">{span.text}</code>;
        }
        return <span key={key}>{span.text}</span>;
      })}
    </>
  );
}

const HEADING_CLASS = {
  1: "text-[17px] font-semibold text-ink",
  2: "mt-2 text-[15px] font-semibold text-ink",
  3: "mt-1 text-[14px] font-semibold text-ink",
  4: "text-[13px] font-semibold text-ink",
} as const;

function Block({ block }: { block: MarkdownBlock }) {
  switch (block.type) {
    case "heading": {
      const Tag = block.level === 1 ? "h3" : block.level === 2 ? "h4" : "h5";
      return (
        <Tag className={HEADING_CLASS[block.level]}>
          <Inline text={block.text} />
        </Tag>
      );
    }
    case "paragraph":
      return (
        <p>
          <Inline text={block.text} />
        </p>
      );
    case "list": {
      const items = block.items.map((item, index) => (
        <li key={`${index}:${item.depth}`} className={cn("pl-0.5 marker:text-faint", item.depth === 1 && "ml-5 list-[circle]")}>
          <Inline text={item.text} />
        </li>
      ));
      return block.ordered ? (
        <ol start={block.start} className="flex list-decimal flex-col gap-1.5 pl-5">
          {items}
        </ol>
      ) : (
        <ul className="flex list-disc flex-col gap-1.5 pl-5">{items}</ul>
      );
    }
    case "table":
      return (
        // Uma tabela larga rola dentro dela; o texto em volta não.
        <div className="scroll-pill overflow-x-auto rounded-[14px] ring-1 ring-inset ring-line">
          <table className="w-full border-collapse text-left text-[12.5px]">
            <thead className="bg-sunken">
              <tr>
                {block.header.map((cell, column) => (
                  <th key={`${column}:${cell}`} scope="col" className="px-3 py-2 align-bottom font-semibold text-ink">
                    <Inline text={cell} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, rowIndex) => (
                <tr key={`${rowIndex}:${row[0] ?? ""}`} className="border-t border-line">
                  {row.map((cell, column) => (
                    <td key={`${column}:${cell}`} className="px-3 py-2 align-top">
                      <Inline text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "quote":
      return (
        <blockquote className="border-l-2 border-line pl-3 text-muted">
          <Inline text={block.text} />
        </blockquote>
      );
    case "rule":
      return <hr className="border-line" />;
  }
}

interface MarkdownProps {
  text: string;
  className?: string;
}

/** Desenha Markdown simples como texto (sem HTML vindo de fora). Feito para respostas de IA, inclusive pela metade. */
export const Markdown = memo(function Markdown({ text, className }: MarkdownProps) {
  const blocks = useMemo(() => parseMarkdown(text), [text]);
  return (
    <div className={cn("flex flex-col gap-3 text-[13.5px] leading-relaxed text-ink", className)}>
      {blocks.map((block, index) => (
        // A resposta só cresce no fim: o índice é estável para os blocos que já chegaram.
        <Block key={`${index}:${block.type}`} block={block} />
      ))}
    </div>
  );
});
