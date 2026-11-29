import { Suspense } from "react";
import { preconnect } from "react-dom";

import { Header } from "@/components/layout/header";
import { getSupabaseEnv } from "@/lib/supabase/env";

import { Dashboard } from "./_dashboard/dashboard";

export default function DashboardPage() {
  // Abre a conexão com o banco enquanto o JavaScript ainda baixa; a primeira consulta já a encontra pronta.
  preconnect(getSupabaseEnv().url, { crossOrigin: "anonymous" });

  return (
    // O cabeçalho já vem no HTML; o painel depende do que está salvo no navegador.
    <Suspense fallback={<Header current="dashboard" />}>
      <Dashboard />
    </Suspense>
  );
}
