import { Loader2 } from "lucide-react";

/** O que o painel lateral mostra no instante em que o código do formulário ainda está chegando. */
export function FormLoading() {
  return (
    <p role="status" className="flex items-center justify-center gap-2.5 py-16 text-[12.5px] text-muted">
      <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Abrindo…
    </p>
  );
}
