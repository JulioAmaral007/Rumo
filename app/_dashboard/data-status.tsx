import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dataStore } from "@/repositories/data-store";

/** O que a página mostra enquanto não há dados: carregando ou a falha, com nova tentativa. */
export function DataStatus({ status }: { status: "loading" | "error" }) {
  if (status === "loading") {
    return (
      <p role="status" className="flex items-center justify-center gap-2.5 py-16 text-[13px] text-muted">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Carregando seus dados…
      </p>
    );
  }

  return (
    <Card role="alert">
      <h1 className="text-[17px] font-semibold text-ink">Não foi possível carregar seus dados</h1>
      <p className="mt-1.5 text-[13px] text-muted">
        O banco não respondeu ou devolveu algo que o app não entende. Nada foi apagado. Confira a internet e tente de
        novo.
      </p>
      <Button variant="outline" onClick={() => void dataStore.retry()} className="mt-4">
        Tentar de novo
      </Button>
    </Card>
  );
}
