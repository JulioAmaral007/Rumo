"use client";

import { Calculator, X } from "lucide-react";
import { memo, useState } from "react";

import { Card } from "@/components/ui/card";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { cn } from "@/lib/utils";
import type { PriceCeilingAsset } from "@/services/price-ceiling.service";

import { clearCeilingPrefill, useCeilingPrefill } from "./ceiling-prefill";
import { PanelHeader } from "./panel-header";
import { PriceCeilingBody } from "./price-ceiling-body";

const ASSET_OPTIONS = [
  { value: "stock", label: "Ação" },
  { value: "fii", label: "FII" },
] as const;

/**
 * Calculadora de preço teto. Ação: Bazin, Graham e Gordon (a da brapi). FII: yield mensal, yield anual e P/VP desejados. Os números são digitados aqui ou
 * vêm de uma sugestão de "Para estudar" ("Abrir no Preço teto"): nada é buscado, guardado nem entra no backup, e
 * fechar a página limpa tudo.
 */
export const PriceCeilingCard = memo(function PriceCeilingCard({ className }: { className?: string }) {
  const prefill = useCeilingPrefill();
  const [asset, setAsset] = useState<PriceCeilingAsset>("stock");
  const [seenNonce, setSeenNonce] = useState(0);

  // Um envio novo troca o tipo de papel (ajuste durante a renderização, sem efeito).
  if (prefill && prefill.nonce !== seenNonce) {
    setSeenNonce(prefill.nonce);
    setAsset(prefill.asset);
  }

  return (
    <Card id="preco-teto" className={cn("@container flex flex-col sm:p-7", className)}>
      <PanelHeader title="Preço teto" icon={Calculator}>
        {prefill && (
          <span className="flex min-h-[38px] items-center gap-1 rounded-full border border-line bg-sunken pr-1 pl-3.5 text-[13px] text-muted">
            Dados de <strong className="font-semibold text-ink">{prefill.ticker}</strong>
            <button
              type="button"
              aria-label={`Limpar dados de ${prefill.ticker}`}
              onClick={clearCeilingPrefill}
              className="grid h-[30px] w-[30px] place-items-center rounded-full text-muted transition-colors hover:bg-raised"
            >
              <X className="h-3.5 w-3.5" aria-hidden />
            </button>
          </span>
        )}
        <SegmentedControl options={ASSET_OPTIONS} value={asset} onChange={setAsset} aria-label="Tipo de papel" />
      </PanelHeader>

      <div className="flex flex-1 flex-col gap-[22px] pt-[22px]">
        <PriceCeilingBody key={`${prefill?.nonce ?? 0}`} asset={asset} prefill={prefill} />

        <p className="mt-auto text-[12px] leading-relaxed text-muted">
          {asset === "fii"
            ? "Uma simulação com os números que você digita, não uma recomendação: nada é buscado nem guardado. Em FII valem o yield mensal, o yield anual e o P/VP desejados: Graham pede lucro por ação e Gordon, dividendos que crescem de forma estável, e um fundo não tem nenhum dos dois. Os dois yields são a mesma conta em escalas diferentes, e o P/VP mede desconto sobre o patrimônio, não retorno. Olhe também a vacância e a qualidade dos imóveis ou recebíveis, e tire do cálculo rendimentos extraordinários, como a venda de um imóvel."
            : "Uma simulação com os números que você digita, não uma recomendação: nada é buscado nem guardado. Use mais de um método e confira dívida, setor e se o lucro e os dividendos se repetem. Empresas de crescimento, cíclicas e bancos distorcem os três; dividendos extraordinários inflam Bazin e Gordon."}
        </p>
      </div>
    </Card>
  );
});
