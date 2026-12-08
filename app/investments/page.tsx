import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";

import { getSupabaseEnv } from "@/lib/supabase/env";

import { InvestmentsSkeleton } from "./investments-skeleton";
import { InvestmentsView } from "./investments-view";

export const metadata: Metadata = {
  title: "Investimentos · Rumo",
};

export default function InvestmentsPage() {
  // Como no painel: abre a conexão com o banco enquanto o JavaScript ainda baixa.
  preconnect(getSupabaseEnv().url, { crossOrigin: "anonymous" });

  return (
    // O mês vem da URL, lida no navegador; o cabeçalho vem do layout, já no HTML.
    <Suspense fallback={<InvestmentsSkeleton />}>
      <InvestmentsView />
    </Suspense>
  );
}
