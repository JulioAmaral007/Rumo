import type { Metadata } from "next";

import { OnboardingView } from "./onboarding-view";

export const metadata: Metadata = {
  title: "Primeiros passos · Rumo",
};

export default function OnboardingPage() {
  return <OnboardingView />;
}
