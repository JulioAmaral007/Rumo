"use client";

import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

interface SortButtonProps<T extends string> {
  /** As ordens possíveis; a primeira é a padrão. Cada toque passa para a próxima e a última volta à primeira. */
  options: readonly { value: T; label: string; icon: LucideIcon }[];
  value: T;
  onChange: (value: T) => void;
  /** O que a lista é, para quem usa leitor de tela: "contas", "ativos". */
  subject: string;
}

/** Um botão só que alterna a ordem de uma lista: o ícone e o nome da ordem de agora, em contorno na padrão. */
export function SortButton<T extends string>({ options, value, onChange, subject }: SortButtonProps<T>) {
  const index = Math.max(
    0,
    options.findIndex((option) => option.value === value)
  );
  const current = options[index];
  const next = options[(index + 1) % options.length];
  if (!current || !next) return null;
  const Icon = current.icon;

  return (
    <Button
      variant={index === 0 ? "outline" : "primary"}
      size="sm"
      onClick={() => onChange(next.value)}
      aria-label={`Ordenar ${subject}: ${current.label}. Toque para mudar.`}
      title={`Ordenar ${subject}`}
    >
      <Icon className="h-4 w-4" aria-hidden />
      {current.label}
    </Button>
  );
}
