"use client";

import dynamic from "next/dynamic";

import { FormLoading } from "@/components/ui/form-loading";

/**
 * Os formulários só aparecem num painel que o usuário abre, então o código deles (react-hook-form, resolvers)
 * não entra no JavaScript da primeira carga. `preloadDashboardForms` os baixa depois da primeira pintura, para o
 * painel já abrir pronto; o `import()` repetido reaproveita a mesma requisição.
 */
export const ExpenseForm = dynamic(() => import("./expense-form").then((module) => module.ExpenseForm), {
  loading: FormLoading,
});

export const WorkSettingsForm = dynamic(
  () => import("./work-settings-form").then((module) => module.WorkSettingsForm),
  { loading: FormLoading }
);

export function preloadDashboardForms() {
  void import("./expense-form");
  void import("./work-settings-form");
}
