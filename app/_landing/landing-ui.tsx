import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { cn } from "@/lib/utils";

/** A largura das seções da landing page: 1240px, com 40px de lado (20px no celular). */
export const WRAP = "mx-auto w-full max-w-[1240px] px-5 md:px-10";

/**
 * Não há cadastro no app (as contas nascem no painel do Supabase): "começar" e "entrar" levam ao login, que manda
 * quem já tem sessão direto ao painel.
 */
export const LOGIN_HREF = "/login";
export const START_HREF = "/login";

export const SECTION_TITLE = "display m-0 text-balance text-[clamp(32px,4.4vw,44px)] font-bold leading-[1.08] tracking-[-0.035em]";
export const CARD = "rounded-[24px] border border-line bg-surface p-6 sm:p-7";

interface EyebrowProps {
  children: React.ReactNode;
  className?: string;
}

/** Rótulo verde em caixa alta acima dos títulos das seções. */
export function Eyebrow({ children, className }: EyebrowProps) {
  return (
    <span className={cn("text-[13px] font-bold uppercase tracking-[0.08em] text-good", className)}>{children}</span>
  );
}

interface SectionIntroProps {
  eyebrow?: string;
  title: string;
  aside?: string;
  /** Dentro de uma faixa escura: rótulo lima e texto claro. */
  onDeep?: boolean;
}

/** Rótulo, título e, à direita, uma frase de apoio que desce para baixo do título quando falta largura. */
export function SectionIntro({ eyebrow, title, aside, onDeep = false }: SectionIntroProps) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-6">
      <div className="flex max-w-[660px] flex-col gap-3.5">
        {eyebrow && <Eyebrow className={onDeep ? "text-lime" : undefined}>{eyebrow}</Eyebrow>}
        <h2 className={SECTION_TITLE}>{title}</h2>
      </div>
      {aside && (
        <p className={cn("m-0 max-w-[400px] text-[17px] leading-[1.55]", onDeep ? "text-on-deep-muted" : "text-muted")}>
          {aside}
        </p>
      )}
    </div>
  );
}

interface CtaLinkProps {
  href: string;
  children: React.ReactNode;
  className?: string;
  id?: string;
}

/** O botão lima com seta: a ação principal da página. */
export function CtaLink({ href, children, className, id }: CtaLinkProps) {
  return (
    <Link
      id={id}
      href={href}
      className={cn(
        "inline-flex h-14 items-center justify-center gap-2.5 rounded-full bg-lime px-[26px] text-[16px] font-bold text-on-lime transition hover:brightness-95 active:scale-[0.98]",
        className
      )}
    >
      {children}
      <ArrowRight className="h-[18px] w-[18px]" strokeWidth={2.2} aria-hidden />
    </Link>
  );
}
