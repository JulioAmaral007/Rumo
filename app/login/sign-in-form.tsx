"use client";

import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";

import { signInAction } from "@/actions/auth.actions";
import { AuthSubmit } from "@/app/_auth/auth-submit";
import { AuthSwitch } from "@/app/_auth/auth-switch";
import { useAuthTrip } from "@/app/_auth/auth-trip";
import { EmailField } from "@/app/_auth/email-field";
import { PasswordField } from "@/app/_auth/password-field";
import { LANDING_PATH, SIGN_UP_PATH } from "@/lib/app-mode";
import { signInSchema, type SignInInput } from "@/schemas/auth.schema";

const FORM_ERROR_ID = "sign-in-error";
/** E-mail e senha: cada um preenchido faz a seta do mapa andar. */
const STEPS = 2;

export function SignInForm() {
  const [error, setError] = useState<string | undefined>();
  const [isWrongCredentials, setIsWrongCredentials] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const { register, handleSubmit, setFocus, formState, control } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: { email: "", password: "" },
  });
  const [email, password] = useWatch({ control, name: ["email", "password"] });
  const filled = Number(signInSchema.shape.email.safeParse(email).success) + Number(password.length > 0);
  useAuthTrip(isSending ? 1 : filled / (STEPS + 1));

  async function onSubmit(data: SignInInput) {
    setError(undefined);
    setIsWrongCredentials(false);
    setIsSending(true);
    const result = await signInAction(data);
    if (result.error) {
      setError(result.error);
      setIsSending(false);
      if (result.isWrongCredentials) {
        setIsWrongCredentials(true);
        // A senha volta selecionada: é só digitar por cima.
        setFocus("password", { shouldSelect: true });
      }
      return;
    }
    // O botão continua travado até a página abrir. A carga completa faz o proxy ler a sessão nova e mandar da landing
    // page para a página do modo da conta.
    window.location.replace(LANDING_PATH);
  }

  const rejectedById = isWrongCredentials ? FORM_ERROR_ID : undefined;

  return (
    // `method="post"`: um envio antes de o JavaScript carregar não pode pôr a senha no endereço.
    <form method="post" onSubmit={handleSubmit(onSubmit)} noValidate className="flex w-full flex-1 flex-col gap-3.5 text-left">
      <EmailField error={formState.errors.email?.message} rejectedById={rejectedById} {...register("email")} />
      <PasswordField
        error={formState.errors.password?.message}
        rejectedById={rejectedById}
        {...register("password")}
      />
      {error && (
        <p id={FORM_ERROR_ID} role="alert" className="text-[14px] font-semibold text-bad">
          {error}
        </p>
      )}
      <AuthSubmit isBusy={formState.isSubmitting || isSending} label="Entrar" busyLabel="Entrando…" />
      <AuthSwitch question="Não tem conta?" href={SIGN_UP_PATH} label="Criar conta" />
    </form>
  );
}
