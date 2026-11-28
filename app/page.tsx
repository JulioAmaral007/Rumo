import { Suspense } from "react";

import { Header } from "@/components/layout/header";

import { Dashboard } from "./_dashboard/dashboard";

export default function DashboardPage() {
  return (
    // O cabeçalho já vem no HTML; o painel depende do que está salvo no navegador.
    <Suspense fallback={<Header />}>
      <Dashboard />
    </Suspense>
  );
}
