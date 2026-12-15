import { Dumbbell, Footprints, Grab, Hand } from "lucide-react";
import type { LucideIcon } from "lucide-react";

import type { SessionId } from "@/lib/workout/plan";

/**
 * Um ícone por sessão, para reconhecer o treino do dia sem ler o nome (pe = perna, pu = empurrar, pl = puxar, cp = extra).
 * Empurrar é a palma aberta e puxar é a mão fechando numa pegada: o gesto de cada um.
 */
export const SESSION_ICONS: Record<SessionId, LucideIcon> = {
  pe: Footprints,
  pu: Hand,
  pl: Grab,
  cp: Dumbbell,
};
