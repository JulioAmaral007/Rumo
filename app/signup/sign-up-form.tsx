"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { MailCheck } from "lucide-react";
import { useForm, useWatch } from "react-hook-form";

import { signUpAction } from "@/actions/auth.actions";
import { AuthSubmit } from "@/app/_auth/auth-submit";
import { AuthSwitch } from "@/app/_auth/auth-switch";
import { useAuthTrip } from "@/app/_auth/auth-trip";
import { EmailField } from "@/app/_auth/email-field";
import { PasswordField } from "@/app/_auth/password-field";
import { LOGIN_PATH, ONBOARDING_PATH } from "@/lib/app-mode";
import { PASSWORD_MIN_LENGTH, signUpSchema, type SignUpInput } from "@/schemas/auth.schema";

/** E-mail, senha e a senha repetida: cada um certo faz a seta do mapa andar. */
const STEPS = 3;

export function SignUpForm() {
  const [error, setError] = useState<string | undefined>();
  const [isSending, setIsSending] = useState(false);
  /** O e-mail para onde foi o link, quando o Supabase pede confirmação. */
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { register, handleSubmit, formState, control } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: { email: "", password: "", passwordConfirmation: "" },
  });
  const [email, password, passwordConfirmation] = useWatch({ control, name: ["email", "password", "passwordConfirmation"] });
  const hasPassword = signUpSchema.shape.password.safeParse(password).success;
  const filled =
    Number(signUpSchema.shape.email.safeParse(email).success) +
    Number(hasPassword) +
    Number(hasPassword && passwordConfirmation === password);
  useAuthTrip(isSending || sentTo ? 1 : filled / (STEPS + 1));

  async function onSubmit(data: SignUpInput) {
    setError(undefined);
    setIsSending(true);
    const result = await signUpAction(data);
    if (result.error) {
      setError(result.error);
      setIsSending(false);
      return;
    }
    if (result.needsConfirmation) {
      setSentTo(data.email);
      return;
    }
    // A carga completa faz o proxy ler a sessão nova.
    window.location.replace(ONBOARDING_PATH);
  }

  if (sentTo) {
    return (
      <div role="status" className="flex flex-1 flex-col items-center text-center">
        <MailCheck className="h-8 w-8" aria-hidden />
        <p className="mt-3 text-[19px] font-bold">Confira o seu e-mail</p>
        <p className="mb-3 mt-2 text-balance text-[15px]">
          {/* Não diz se o e-mail já tinha conta: o Supabase responde igual nos dois casos. */}
          Se <strong className="break-all">{sentTo}</strong> ainda não tinha conta, o link de confirmação chega
          em instantes. Abra-o neste navegador para continuar.
        </p>
        <AuthSwitch question="Já confirmou?" href={LOGIN_PATH} label="Entrar" />
      </div>
    );
  }

  return (
    // `method="post"`: um envio antes de o JavaScript carregar não pode pôr a senha no endereço.
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full flex-1 flex-col gap-2.5 text-left">
      <EmailField error={formState.errors.email?.message} {...register("email")} />
      <PasswordField
        hint={`Pelo menos ${PASSWORD_MIN_LENGTH} caracteres.`}
        autoComplete="new-password"
        error={formState.errors.password?.message}
        {...register("password")}
      />
      <PasswordField
        id="passwordConfirmation"
        label="Repita a senha"
        autoComplete="new-password"
        error={formState.errors.passwordConfirmation?.message}
        {...register("passwordConfirmation")}
      />
      {error && (
        <p role="alert" className="text-[14px] font-semibold text-bad">
          {error}
        </p>
      )}
      <AuthSubmit isBusy={formState.isSubmitting || isSending} label="Criar conta" busyLabel="Criando…" />
      <AuthSwitch question="Já tem conta?" href={LOGIN_PATH} label="Entrar" />
    </form>
  );
}
