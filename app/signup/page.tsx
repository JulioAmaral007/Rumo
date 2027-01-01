import type { Metadata } from "next";

import { AuthFrame } from "@/app/_auth/auth-frame";

import { SignUpForm } from "./sign-up-form";

export const metadata: Metadata = {
  title: "Criar conta · Rumo",
};

export default function SignUpPage() {
  return (
    <AuthFrame isDense title="Comece o seu mapa" description="Crie a conta e lance o primeiro dia.">
      <SignUpForm />
    </AuthFrame>
  );
}
