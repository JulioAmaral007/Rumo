import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";

import { getSupabaseEnv } from "@/lib/supabase/env";

import { WorkoutSkeleton } from "./workout-skeleton";
import { WorkoutView } from "./workout-view";

export const metadata: Metadata = {
  title: "Treino · Rumo",
};

export default function WorkoutPage() {
  // Como nas outras páginas: abre a conexão com o banco enquanto o JavaScript ainda baixa.
  preconnect(getSupabaseEnv().url, { crossOrigin: "anonymous" });

  return (
    // O cabeçalho vem do layout, já no HTML; a página só lê os dados no navegador.
    <Suspense fallback={<WorkoutSkeleton />}>
      <WorkoutView />
    </Suspense>
  );
}
