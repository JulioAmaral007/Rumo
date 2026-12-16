import type { Metadata } from "next";
import { cookies } from "next/headers";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { MODE_COOKIE, parseAppMode } from "@/lib/app-mode";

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
          <div className="absolute right-4 top-4 lg:left-4 lg:right-auto">
            <ThemeToggle />
          </div>

          <div className="flex w-full max-w-[400px] flex-col items-center text-center">
            <p className="flex items-center gap-2.5">
              <Logo />
              <span className="display text-[28px] leading-none text-ink">rumo</span>
            </p>
            <h1 className="display mt-6 text-balance text-[clamp(28px,7vw,36px)] leading-[1.1] text-ink">
              Bom te ver de novo
            </h1>
            <p className="mt-3 max-w-[36ch] text-balance text-[15px] text-muted">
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
