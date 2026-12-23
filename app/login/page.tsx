import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LANDING_PATH, MODE_COOKIE, parseAppMode } from "@/lib/app-mode";

import { LoginShowcase } from "./login-showcase";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = {
  title: "Entrar · Rumo",
};

export default async function LoginPage() {
  // A última escolha já vem marcada.
  const mode = parseAppMode((await cookies()).get(MODE_COOKIE)?.value);

  return (
    // Ocupa a janela inteira, por cima da moldura do painel.
    <div className="fixed inset-0 overflow-y-auto bg-shell">
      <div className="grid min-h-full lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:p-3">
        <div className="relative isolate flex flex-col items-center justify-center px-6 py-20">
          <div className="dot-field absolute inset-x-0 bottom-0 -z-10 h-2/5" aria-hidden />
          {/* A volta para a landing page e o tema: um em cada canto no celular, juntos à esquerda do `lg` para cima. */}
          <div className="absolute inset-x-4 top-4 flex items-center justify-between gap-2 lg:justify-start">
            <Link
              href={LANDING_PATH}
              className="flex h-11 items-center gap-2 rounded-full px-4 text-[13px] font-medium text-muted transition-colors hover:bg-raised hover:text-ink"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden />
              Início
            </Link>
            <ThemeToggle />
          </div>

          <div className="flex w-full max-w-[400px] flex-col items-center text-center">
            <p className="flex items-center gap-2.5">
              <Logo />
              <span className="display text-[23px] leading-none text-ink">rumo</span>
            </p>
            <h1 className="display mt-6 text-balance text-[clamp(23px,5.6vw,30px)] leading-[1.1] text-ink">
              Bom te ver de novo
            </h1>
            <p className="mt-3 max-w-[36ch] text-balance text-[14px] text-muted">
              Escolha o que abrir: as suas finanças ou as contas da casa.
            </p>

            <div className="mt-10 w-full">
              <SignInForm initialMode={mode} />
            </div>
          </div>
        </div>

        <LoginShowcase className="hidden lg:flex" />
      </div>
    </div>
  );
}
