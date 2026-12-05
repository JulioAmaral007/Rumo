"use client";

import dynamic from "next/dynamic";

import { FormLoading } from "@/components/ui/form-loading";

/** Como nas outras páginas: o código do formulário só chega quando o painel vai abrir. */
export const MeasuresForm = dynamic(() => import("./measures-form").then((module) => module.MeasuresForm), {
  loading: FormLoading,
});

export function preloadWorkoutForms() {
  void import("./measures-form");
}
