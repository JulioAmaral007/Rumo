import { createContext, useContext, useLayoutEffect } from "react";

import type { AuthRouteVariant } from "./auth-route";

/** Onde a seta do mapa está: a parte do caminho já andada (de 0 a 1) e que paradas ele tem. */
export interface AuthTrip {
  progress: number;
  variant: AuthRouteVariant;
}

export const AuthTripContext = createContext<((trip: AuthTrip) => void) | null>(null);

/** O formulário diz à moldura quanto já foi preenchido, e a seta anda. */
export function useAuthTrip(progress: number, variant: AuthRouteVariant = "all"): void {
  const setTrip = useContext(AuthTripContext);

  useLayoutEffect(() => {
    setTrip?.({ progress, variant });
  }, [setTrip, progress, variant]);
}
