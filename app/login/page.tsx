import type { Metadata } from "next";

import { AuthFrame } from "@/app/_auth/auth-frame";

import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Entrar · Rumo",
};

/** O que a volta do e-mail de confirmação (`app/auth/confirm`) quer dizer a quem cai aqui. */
const NOTICES: Record<string, string> = {
  confirmed: "E-mail confirmado. Entre com a sua senha.",
  "link-expired": "O link de confirmação venceu ou já foi usado. Tente entrar ou crie a conta de novo.",
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { notice } = await searchParams;

  return (
    <AuthFrame title="Bom te ver de novo" description="Entre para ver como está o seu mês.">
      {typeof notice === "string" && NOTICES[notice] && (
        <p role="status" className="rounded-[14px] bg-surface px-4 py-3 text-[14px] font-medium">
          {NOTICES[notice]}
        </p>
      )}
      <SignInForm />
    </AuthFrame>
  );
}
