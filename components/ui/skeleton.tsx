/**
 * As peças dos esqueletos de carregamento: o contorno dos cards enquanto os dados não chegam. Cada página monta o seu
 * com a mesma grade dos cards de verdade, para nada pular quando eles aparecem.
 */
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** Um bloco no lugar de um texto, número ou controle. O tamanho e o canto vêm de `className`. */
export function Bone({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={cn("block animate-pulse rounded-full bg-raised motion-reduce:animate-none", className)} style={style} />
  );
}

/** O mesmo, sobre o card escuro de destaque. */
export function DeepBone({ className }: { className?: string }) {
  return <Bone className={cn("bg-deep-empty", className)} />;
}

/** Um card vazio, sem a animação de entrada: quem entra com ela é o card de verdade. */
export function SkeletonCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return <Card className={cn("flex min-w-0 animate-none flex-col gap-4", className)}>{children}</Card>;
}

/** O ícone e o título de um card, com um controle opcional na outra ponta. */
export function SkeletonHeading({ action = false }: { action?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Bone className="h-5 w-5 rounded-[6px]" />
        <Bone className="h-5 w-36" />
      </div>
      {action && <Bone className="h-9 w-24" />}
    </div>
  );
}

/** Linhas de uma lista: o nome à esquerda e o valor à direita. */
export function SkeletonRows({ count }: { count: number }) {
  return (
    <div className="flex flex-col">
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className="flex h-12 items-center justify-between gap-4 border-t border-line">
          <Bone className={cn("h-3.5", index % 2 === 0 ? "w-36" : "w-24")} />
          <Bone className="h-3.5 w-16" />
        </div>
      ))}
    </div>
  );
}

/** Colunas de um gráfico, com alturas variadas e sempre as mesmas. */
export function SkeletonColumns({ count, className }: { count: number; className?: string }) {
  return (
    <div className={cn("flex items-end gap-1.5 sm:gap-2", className)}>
      {Array.from({ length: count }, (_, index) => (
        <Bone key={index} className="flex-1 rounded-[6px]" style={{ height: `${45 + ((index * 37) % 50)}%` }} />
      ))}
    </div>
  );
}

/** O resumo no topo de uma página: rótulo, número grande, frase, barra e legenda. */
export function SkeletonHero({ className, legend = 4 }: { className?: string; legend?: number }) {
  return (
    <SkeletonCard className={cn("gap-7 sm:p-8", className)}>
      <div className="flex flex-col gap-4">
        <Bone className="h-3.5 w-40" />
        <Bone className="h-16 w-64 max-w-full rounded-[14px]" />
        <Bone className="h-4 w-full max-w-md" />
      </div>
      <Bone className="h-4 w-full" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {Array.from({ length: legend }, (_, index) => (
          <div key={index} className="flex flex-col gap-2">
            <Bone className="h-3 w-20" />
            <Bone className="h-4 w-24" />
          </div>
        ))}
      </div>
    </SkeletonCard>
  );
}

/** O título de uma página: o texto pequeno, o nome grande e a pílula ao lado. */
export function SkeletonPageHeading({ className }: { className?: string }) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="flex flex-col gap-3">
        <Bone className="h-3.5 w-52" />
        <Bone className="h-11 w-72 max-w-full rounded-[14px]" />
      </div>
      <Bone className="h-11 w-64 max-w-full" />
    </div>
  );
}

/** Os números, cada um no seu card pequeno (quatro, a menos que a página tenha outra conta). */
export function SkeletonStats({ className, count = 4 }: { className?: string; count?: number }) {
  return (
    <div
      className={cn(
        "grid grid-cols-[repeat(auto-fit,minmax(min(100%,230px),1fr))] gap-3 max-lg:sm:grid-cols-2 sm:gap-4",
        className
      )}
    >
      {Array.from({ length: count }, (_, index) => (
        <SkeletonCard key={index} className="gap-3 rounded-[18px] px-5 py-4 sm:px-6 sm:py-5 xl:px-6 xl:py-5">
          <Bone className="h-3.5 w-32" />
          <Bone className="h-7 w-28 rounded-[10px]" />
          <Bone className="h-3 w-40 max-w-full" />
        </SkeletonCard>
      ))}
    </div>
  );
}

/** A moldura do esqueleto: para o leitor de tela, só a frase; o desenho é enfeite. */
export function SkeletonStatus({ children }: { children: React.ReactNode }) {
  return (
    <div role="status">
      <span className="sr-only">Carregando seus dados…</span>
      <div aria-hidden>{children}</div>
    </div>
  );
}
