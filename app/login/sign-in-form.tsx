"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Mail } from "lucide-react";
import { useForm } from "react-hook-form";

import { signInAction } from "@/actions/auth.actions";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { HOME_BY_MODE, rememberAppMode, type AppMode } from "@/lib/app-mode";
import { signInSchema, type SignInInput } from "@/schemas/auth.schema";

import { PasswordField } from "./password-field";

const FORM_ERROR_ID = "sign-in-error";

const MODE_OPTIONS = [
  { value: "personal", label: "Pessoal" },
  { value: "house", label: "Casa" },
] as const;

export function SignInForm({ initialMode }: { initialMode: AppMode }) {
  const [mode, setMode] = useState<AppMode>(initialMode);
  const [error, setError] = useState<string | undefined>();
  const [isWrongCredentials, setIsWrongCredentials] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const { register, handleSubmit, setFocus, formState } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const isBusy = formState.isSubmitting || isLeaving;

  async function onSubmit(data: SignInInput) {
    setError(undefined);
    setIsWrongCredentials(false);
    const result = await signInAction(data);
    if (result.error) {
      setError(result.error);
      if (result.isWrongCredentials) {
        setIsWrongCredentials(true);
        // A senha volta selecionada: é só digitar por cima.
        setFocus("password", { shouldSelect: true });
      }
      return;
    }
    // O botão continua travado até a página abrir. A carga completa faz o proxy ler a sessão nova.
    setIsLeaving(true);
    rememberAppMode(mode);
    window.location.replace(HOME_BY_MODE[mode]);
  }

  return (
    // `method="post"`: um envio antes de o JavaScript carregar não pode pôr a senha no endereço.
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full flex-col gap-4 text-left">
      <SegmentedControl aria-label="O que abrir" options={MODE_OPTIONS} value={mode} onChange={setMode} stretch />
      <FormField label="E-mail" htmlFor="email" error={formState.errors.email?.message}>
        <Input
          id="email"
          type="email"
          icon={Mail}
          inputMode="email"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={Boolean(formState.errors.email) || isWrongCredentials}
          aria-describedby={
            [formState.errors.email && "email-error", isWrongCredentials && FORM_ERROR_ID].filter(Boolean).join(" ") ||
            undefined
          }
          {...register("email")}
        />
      </FormField>
      <PasswordField
        error={formState.errors.password?.message}
        rejectedById={isWrongCredentials ? FORM_ERROR_ID : undefined}
        {...register("password")}
      />
      {error && (
        <p id={FORM_ERROR_ID} role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="mt-2 h-14 w-full text-[14px]" disabled={isBusy}>
        {isBusy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
        {isBusy ? "Entrando…" : "Entrar"}
      </Button>
    </form>
  );
}
