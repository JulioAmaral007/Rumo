import type { LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";

interface SettingsSectionProps {
  icon: LucideIcon;
  title: string;
  description: string;
  children: React.ReactNode;
  className?: string;
}

/** Um grupo de configurações: cartão com ícone, título e uma frase do que ele ajusta. */
export function SettingsSection({ icon: Icon, title, description, children, className }: SettingsSectionProps) {
  return (
    <section
      className={cn(
        "@container flex flex-col gap-5 rounded-[22px] bg-sunken p-4 ring-1 ring-inset ring-line sm:p-5",
        className
      )}
    >
      <header className="flex items-start gap-3.5">
        <span className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-lime-soft text-good ring-1 ring-inset ring-lime-line">
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <div className="min-w-0 pt-0.5">
          <h3 className="text-[17px] leading-tight font-semibold text-ink">{title}</h3>
          <p className="mt-1 text-[13.5px] leading-snug text-muted">{description}</p>
        </div>
      </header>
      {children}
    </section>
  );
}

interface SettingsBlockProps {
  title: string;
  description: string;
  children: React.ReactNode;
}

/** Uma ação (ou duas) dentro de um grupo, com o que ela faz escrito acima dos botões. */
export function SettingsBlock({ title, description, children }: SettingsBlockProps) {
  return (
    <div className="flex flex-col gap-3 rounded-[18px] bg-surface p-4 ring-1 ring-inset ring-line">
      <div>
        <h4 className="text-[15px] font-semibold text-ink">{title}</h4>
        <p className="mt-0.5 text-[13.5px] leading-snug text-muted">{description}</p>
      </div>
      <div className="flex flex-wrap gap-2.5">{children}</div>
    </div>
  );
}

/** A faixa verde que mostra, ao vivo, o que o valor digitado faz (como a prévia do novo gasto). */
export function SettingsPreview({ children }: { children: React.ReactNode }) {
  return (
    <p
      aria-live="polite"
      className="rounded-[16px] bg-lime-soft px-4 py-3 text-[13.5px] leading-snug text-ink ring-1 ring-inset ring-lime-line"
    >
      {children}
    </p>
  );
}
