"use client";

import dynamic from "next/dynamic";

import { FormLoading } from "@/components/ui/form-loading";

/** Como em `app/_dashboard/lazy-forms.tsx`: o código dos formulários só chega quando o painel vai abrir. */
export const AssetForm = dynamic(() => import("./asset-form").then((module) => module.AssetForm), {
  loading: FormLoading,
});

export const AssetDetails = dynamic(() => import("./asset-details").then((module) => module.AssetDetails), {
  loading: FormLoading,
});

export const InvestmentForm = dynamic(
  () => import("./investment-form").then((module) => module.InvestmentForm),
  { loading: FormLoading }
);

export const DividendForm = dynamic(() => import("./dividend-form").then((module) => module.DividendForm), {
  loading: FormLoading,
});

export const YieldSettingsForm = dynamic(
  () => import("./yield-settings-form").then((module) => module.YieldSettingsForm),
  { loading: FormLoading }
);

export function preloadInvestmentForms() {
  void import("./asset-form");
  void import("./asset-details");
  void import("./investment-form");
  void import("./dividend-form");
  void import("./yield-settings-form");
}
