import type { Metadata } from "next";

import { LandingPage } from "./_landing/landing-page";

export const metadata: Metadata = {
  title: "Rumo · Saiba quanto vai sobrar antes do mês acabar",
  description:
    "Para quem ganha por hora, por dia ou por projeto: lance as horas e veja quanto vai entrar, quando as contas ficam cobertas e o que fazer com a sobra.",
};

// Pública e sem dado de ninguém: a página é a mesma para todos.
export default function LandingRoute() {
  return <LandingPage />;
}
