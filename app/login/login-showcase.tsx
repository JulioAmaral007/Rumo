import { ChartColumn, CreditCard, Dumbbell, Repeat, ShoppingBag, Wallet, type LucideIcon } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

/** Diâmetros dos anéis, em px, todos com o mesmo centro da bússola. */
const RINGS = [240, 380, 540, 720, 920, 1140];

/**
 * Os gastos e a sobra usam a cor que o painel dá a cada um; as outras páginas, a do texto. As posições deixam a
 * bússola livre na menor largura em que o painel aparece (1024px).
 */
const TAGS: { label: string; icon: LucideIcon; color: string; position: string }[] = [
  { label: "Fixos", icon: Repeat, color: "text-accent", position: "left-[14%] top-[17%]" },
  { label: "Investimentos", icon: ChartColumn, color: "text-ink", position: "right-[12%] top-[9%]" },
  { label: "Parcelas", icon: CreditCard, color: "text-parcel", position: "right-[6%] top-[38%]" },
  { label: "Avulsos", icon: ShoppingBag, color: "text-single", position: "left-[6%] top-[53%]" },
  { label: "Sobra", icon: Wallet, color: "text-good", position: "right-[8%] top-[70%]" },
  { label: "Treino", icon: Dumbbell, color: "text-ink", position: "left-[16%] top-[79%]" },
];

/** Painel ao lado do login, só em telas largas: a bússola no centro e, em volta, o que o app acompanha. */
export function LoginShowcase({ className }: { className?: string }) {
  return (
    <aside className={cn("flex-col overflow-hidden rounded-[36px] border border-line bg-sunken", className)}>
      <div className="relative min-h-[320px] flex-1" aria-hidden>
        {/* Os anéis somem antes de chegar ao texto. */}
        <div className="absolute inset-0 overflow-hidden [mask-image:linear-gradient(to_bottom,black_65%,transparent)]">
          {RINGS.map((size) => (
            <span
              key={size}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-planned/70"
              style={{ width: size, height: size }}
            />
          ))}
        </div>

        <div className="absolute left-1/2 top-1/2 flex h-40 w-40 -translate-x-1/2 -translate-y-1/2 -rotate-6 items-center justify-center rounded-[44px] border border-lime-line bg-lime-soft shadow-pop">
          <Logo className="h-24 w-24 rotate-6" />
        </div>

        {TAGS.map(({ label, icon: Icon, color, position }) => (
          <span
            key={label}
            className={cn(
              "absolute flex h-12 items-center gap-2.5 rounded-full border border-line bg-surface px-5 text-[14px] font-medium text-muted",
              position
            )}
          >
            <Icon className={cn("h-[18px] w-[18px]", color)} strokeWidth={1.8} />
            {label}
          </span>
        ))}
      </div>

      <div className="px-8 pb-[clamp(32px,6vh,72px)] text-center">
        <p className="display mx-auto max-w-[20ch] text-balance text-[clamp(26px,2.4vw,36px)] leading-[1.1] text-ink">
          Veja <span className="text-good">pra onde vai o salário</span> antes de ele chegar
        </p>
        <p className="mx-auto mt-3 max-w-[46ch] text-balance text-[15px] text-muted">
          O que este mês custa e quanto sobra, com os investimentos e os treinos no mesmo lugar.
        </p>
      </div>
    </aside>
  );
}
