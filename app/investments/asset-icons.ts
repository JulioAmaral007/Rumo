import { Bitcoin, Building2, ChartCandlestick, ChartPie, Globe, Landmark, PiggyBank, type LucideIcon } from "lucide-react";

import type { AssetClass } from "@/types/asset";

/**
 * Um ícone por classe, que diz o que ela é antes de o texto ser lido: velas (ações), prédio (fundos imobiliários),
 * pizza (ETF, a cesta de ativos), prédio público (Tesouro), moeda (cripto), globo (exterior) e cofrinho (reserva).
 */
export const CLASS_ICONS: Record<AssetClass, LucideIcon> = {
  stock: ChartCandlestick,
  fii: Building2,
  etf: ChartPie,
  treasury: Landmark,
  crypto: Bitcoin,
  international: Globe,
};

export const RESERVE_ICON = PiggyBank;
