import { Suspense } from "react";
import { preconnect } from "react-dom";

import { getSupabaseEnv } from "@/lib/supabase/env";

import { Dashboard } from "@/app/_dashboard/dashboard";
import { DashboardSkeleton } from "@/app/_dashboard/dashboard-skeleton";

export default function DashboardPage() {
  // Abre a conexão com o banco enquanto o JavaScript ainda baixa; a primeira consulta já a encontra pronta.
  preconnect(getSupabaseEnv().url, { crossOrigin: "anonymous" });

  return (
    // O cabeçalho vem do layout, já no HTML; o painel depende do mês na URL, lido no navegador.
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  );
}
