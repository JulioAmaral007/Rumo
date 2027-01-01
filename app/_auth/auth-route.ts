/** O que o mapa das telas de entrada mostra: as paradas do caminho, a chegada e a faixa do pé. */
import {
  CalendarDays,
  ChartColumn,
  CreditCard,
  Dumbbell,
  House,
  PiggyBank,
  ReceiptText,
  Repeat,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Target,
  Timer,
  UtensilsCrossed,
  type LucideIcon,
} from "lucide-react";

import type { AppMode } from "@/lib/app-mode";

/** `all` antes de se saber o modo da conta; os outros, o modo escolhido no onboarding. */
export type AuthRouteVariant = "all" | AppMode;

export interface AuthStop {
  label: string;
  icon: LucideIcon;
}

export interface AuthRoute {
  stops: readonly AuthStop[];
  /** O nome da bandeira, no fim do caminho. */
  finish: string;
  headline: { before: string; highlight: string; after: string };
  description: string;
}

const HOURS: AuthStop = { label: "Horas do dia", icon: Timer };
const FIXED: AuthStop = { label: "Fixos", icon: Repeat };
const INSTALLMENTS: AuthStop = { label: "Parcelas", icon: CreditCard };
const SINGLES: AuthStop = { label: "Avulsos", icon: ShoppingBag };
const RECEIPTS: AuthStop = { label: "Notas fiscais", icon: ReceiptText };
const WORKOUT: AuthStop = { label: "Treino", icon: Dumbbell };
const INVESTMENTS: AuthStop = { label: "Investimentos", icon: ChartColumn };
const ANALYSIS: AuthStop = { label: "Análise com IA", icon: Sparkles };

const SALARY_HEADLINE = { before: "Veja", highlight: "pra onde vai o salário", after: "antes de ele chegar" };

export const AUTH_ROUTES: Record<AuthRouteVariant, AuthRoute> = {
  all: {
    stops: [HOURS, FIXED, INSTALLMENTS, SINGLES, RECEIPTS, { label: "Casa", icon: House }, WORKOUT, INVESTMENTS, ANALYSIS],
    finish: "Sua sobra",
    headline: SALARY_HEADLINE,
    description: "O que este mês custa e quanto sobra, com os investimentos, os treinos e as contas da casa no mesmo lugar.",
  },
  personal: {
    stops: [HOURS, FIXED, INSTALLMENTS, SINGLES, WORKOUT, INVESTMENTS, ANALYSIS],
    finish: "Sua sobra",
    headline: SALARY_HEADLINE,
    description: "As horas do dia, as contas do mês, os investimentos e o treino, numa conta só sua.",
  },
  house: {
    stops: [
      { label: "Contas da casa", icon: House },
      { label: "Compras", icon: ShoppingCart },
      { label: "Comida da semana", icon: UtensilsCrossed },
      RECEIPTS,
      { label: "Metas", icon: Target },
      { label: "Caixinhas", icon: PiggyBank },
      { label: "Mês a mês", icon: CalendarDays },
    ],
    finish: "Cada um paga",
    headline: { before: "Veja", highlight: "quanto a casa custa", after: "antes de a fatura fechar" },
    description: "Contas, compras, notas fiscais e caixinhas, com a parte de cada pessoa.",
  },
};
