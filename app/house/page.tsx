import type { Metadata } from "next";
import { Suspense } from "react";
import { preconnect } from "react-dom";

import { getSupabaseEnv } from "@/lib/supabase/env";

import { HouseSkeleton } from "./house-skeleton";
import { HouseView } from "./house-view";

export const metadata: Metadata = {
  title: "Casa · Rumo",
};

export default function HousePage() {
  // Como nas outras páginas: abre a conexão com o banco enquanto o JavaScript ainda baixa.
  preconnect(getSupabaseEnv().url, { crossOrigin: "anonymous" });

  return (
    <Suspense fallback={<HouseSkeleton />}>
      <HouseView />
    </Suspense>
  );
}
