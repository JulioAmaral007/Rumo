import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";

import { Header } from "@/components/layout/header";
import { getSupabaseEnv } from "@/lib/supabase/env";

import { InvestmentsView } from "./investments-view";

export const metadata: Metadata = {
  title: "Investimentos · Rumo",
};

export default function InvestmentsPage() {
  // Como no painel: abre a conexão com o banco enquanto o JavaScript ainda baixa.
  preconnect(getSupabaseEnv().url, { crossOrigin: "anonymous" });

  return (
    // O mês vem da URL, lida no navegador; o cabeçalho já vai no HTML.
    <Suspense fallback={<Header current="investments" />}>
      <InvestmentsView />
    </Suspense>
  );
}
