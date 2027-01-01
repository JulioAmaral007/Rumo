import { cn } from "@/lib/utils";

/** A largura da landing page: 1440px, com 28px de lado (14px no celular). */
export const WRAP = "mx-auto w-full max-w-[1440px] px-3.5 sm:px-7";

/**
 * Não há cadastro no app (as contas nascem no painel do Supabase): "começar" e "entrar" levam ao login, que manda
 * quem já tem sessão direto ao painel.
 */
export const LOGIN_HREF = "/login";
export const START_HREF = "/login";

export const PANEL = "min-w-0 rounded-[24px] bg-surface px-[18px] py-[22px] sm:rounded-[28px] sm:p-8";
export const PANEL_TITLE = "m-0 text-balance text-[19px] font-bold leading-[1.15] tracking-[-0.03em] sm:text-[25px]";
export const SECTION_TITLE =
  "m-0 text-balance text-[30px] font-bold leading-[1.04] tracking-[-0.04em] md:text-[34px] xl:text-[42px]";
export const HERO_TITLE =
  "m-0 text-balance text-[clamp(38px,6.2vw,84px)] font-bold leading-[0.98] tracking-[-0.05em]";
export const LEAD = "m-0 text-pretty text-[16px] leading-normal text-muted sm:text-[17px]";
export const PILL_LINK =
  "inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-bold transition hover:opacity-90 active:scale-[0.98]";

/** "R$ 5.280", sem centavos, como nas prévias da página. */
export function formatWhole(value: number): string {
  // Espaço que não quebra: o "R$" nunca fica numa linha e o número em outra.
  return `${value < 0 ? "−" : ""}R$\u00a0${Math.round(Math.abs(value)).toLocaleString("pt-BR")}`;
}

interface SectionHeadProps {
  id: string;
  title: string;
  lead: string;
}

/** O título de uma seção, com a frase de apoio ao lado (embaixo quando falta largura). */
export function SectionHead({ id, title, lead }: SectionHeadProps) {
  return (
    <div
      id={id}
      className="mb-6 mt-16 grid scroll-mt-6 items-end gap-x-[60px] gap-y-5 sm:mt-20 lg:mb-9 lg:mt-[84px] lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]"
    >
      <h2 className={cn(SECTION_TITLE, "display font-bold")}>{title}</h2>
      <p className={LEAD}>{lead}</p>
    </div>
  );
}
