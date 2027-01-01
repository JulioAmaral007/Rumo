"use client";

import { useState, type FormEvent } from "react";
import { House, Wallet } from "lucide-react";

import { completeOnboardingAction } from "@/actions/auth.actions";
import { AuthSubmit } from "@/app/_auth/auth-submit";
import { useAuthTrip } from "@/app/_auth/auth-trip";
import { ChoiceCards } from "@/components/ui/choice-cards";
import { HOME_BY_MODE, type AppMode } from "@/lib/app-mode";

const MODE_OPTIONS = [
  {
    value: "personal",
    label: "Pessoal",
    icon: Wallet,
    description: "Seu salário por hora, as contas do mês, investimentos e treino.",
  },
  {
    value: "house",
    label: "Casa",
    icon: House,
    description: "As contas e compras da casa divididas por dois, numa conta usada pelas duas pessoas.",
  },
] as const;

export function OnboardingForm() {
  const [mode, setMode] = useState<AppMode | null>(null);
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  // A escolha troca as paradas do mapa e leva a seta até o meio; salvar leva até a chegada.
  useAuthTrip(isSaving ? 1 : mode ? 0.5 : 0, mode ?? "all");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!mode) return;
    setError(undefined);
    setIsSaving(true);
    const result = await completeOnboardingAction({ mode });
    if (result.error) {
      setError(result.error);
      setIsSaving(false);
      return;
    }
    // O botão continua travado até a página abrir.
    window.location.replace(HOME_BY_MODE[mode]);
  }

  return (
    <form onSubmit={handleSubmit} className="flex w-full flex-1 flex-col gap-3.5">
      <ChoiceCards
        aria-label="O que esta conta abre"
        options={MODE_OPTIONS}
        value={mode}
        onChange={setMode}
        className="grid-cols-1 gap-2.5 [&>button]:min-h-0 [&>button]:p-3.5 [&>button>svg]:mb-0.5"
      />
      <p className="text-balance text-[14px]">
        A escolha fica salva na conta. Para usar as duas, crie uma conta para cada.
      </p>
      {error && (
        <p role="alert" className="text-[14px] font-semibold text-bad">
          {error}
        </p>
      )}
      <AuthSubmit isBusy={isSaving} disabled={!mode} label="Começar" busyLabel="Preparando…" />
    </form>
  );
}
