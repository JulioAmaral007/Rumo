import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dataStore } from "@/repositories/data-store";

/** A falha ao carregar os dados, com nova tentativa. Enquanto carregam, cada página mostra o próprio esqueleto. */
export function DataError() {
  return (
    <Card role="alert">
      <h1 className="text-[15px] font-semibold text-ink">Não foi possível carregar seus dados</h1>
      <p className="mt-1.5 text-[12.5px] text-muted">
        O banco não respondeu ou devolveu algo que o app não entende. Nada foi apagado. Confira a internet e tente de
        novo.
      </p>
      <Button variant="outline" onClick={() => void dataStore.retry()} className="mt-4">
        Tentar de novo
      </Button>
    </Card>
  );
}
