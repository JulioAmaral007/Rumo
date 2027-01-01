"use client";

import { LogOut } from "lucide-react";

import { AuthFrame, CORNER_BUTTON } from "@/app/_auth/auth-frame";
import { signOut } from "@/components/layout/account-menu";

import { OnboardingForm } from "./onboarding-form";

/** Só a conta recém-criada chega aqui: o proxy manda as outras direto para dentro. */
export function OnboardingView() {
  return (
    <AuthFrame
      isDense
      title="Como você vai usar o rumo?"
      description="Escolha o que esta conta abre."
      corner={
        <button type="button" onClick={() => void signOut()} className={CORNER_BUTTON}>
          <LogOut className="h-[18px] w-[18px]" aria-hidden />
          Sair
        </button>
      }
    >
      <OnboardingForm />
    </AuthFrame>
  );
}
