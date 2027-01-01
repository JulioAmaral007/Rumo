"use client";

import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

import { mapColor } from "@/app/_dashboard/map-terrain";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { LANDING_PATH } from "@/lib/app-mode";
import { MAP_BOTTOM_CARD_CLASS, MAP_SIDE_CARD_CLASS } from "@/lib/board";
import { currentMonthKey, monthName, parseMonthKey, todayDateValue } from "@/lib/month";
import { getSalaryMap } from "@/lib/salary-map";
import { capitalize, cn } from "@/lib/utils";

import { AuthMap } from "./auth-map";
import { AuthPromo } from "./auth-promo";
import { AUTH_ROUTES } from "./auth-route";
import { AuthTripContext, type AuthTrip } from "./auth-trip";
import { useAuthCamera } from "./use-auth-camera";

/** O botão do canto, ao lado do tema: "Início" por padrão. */
export const CORNER_BUTTON =
  "flex h-12 cursor-pointer items-center gap-2 rounded-full bg-surface pl-4 pr-5 text-[15px] font-semibold text-ink shadow-float transition-colors hover:bg-raised";

const subscribeNever = () => () => {};
const readMonth = () => currentMonthKey(todayDateValue());
const readServerMonth = () => null;

interface AuthFrameProps {
  title: string;
  description: string;
  children: React.ReactNode;
  /** Troca a volta para a landing page, que quem já tem sessão não consegue abrir. */
  corner?: React.ReactNode;
  /** Formulário com três campos (o cadastro): o card aperta para caber na altura fixa. */
  isDense?: boolean;
}

/**
 * A moldura das telas de entrada: o mapa do mês na janela inteira, o formulário num card lima e o card do pé, nas
 * mesmas medidas dos cards sobre o mapa das páginas do app. Abaixo de 1100px o mapa fica em cima e os cards embaixo.
 */
export function AuthFrame({ title, description, children, corner, isDense = false }: AuthFrameProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const promoRef = useRef<HTMLElement>(null);
  const [trip, setTrip] = useState<AuthTrip>({ progress: 0, variant: "all" });
  // O mês é o do relógio de quem abre: o mapa só é desenhado no navegador.
  const month = useSyncExternalStore(subscribeNever, readMonth, readServerMonth);
  const monthIndex = month ? parseMonthKey(month).monthIndex : null;
  const map = monthIndex === null ? null : getSalaryMap(monthIndex);
  const camera = useAuthCamera(mapRef, cardRef, promoRef, map?.routeBounds ?? null);
  const route = AUTH_ROUTES[trip.variant];

  return (
    <div className="fixed inset-0 overflow-y-auto overflow-x-hidden bg-shell">
      <div className="relative flex min-h-full flex-col">
        <div
          ref={mapRef}
          aria-hidden
          className="relative h-[clamp(270px,46vw,440px)] flex-none overflow-hidden rounded-b-[28px] bg-route-ground min-[1100px]:absolute min-[1100px]:inset-0 min-[1100px]:h-auto min-[1100px]:rounded-none"
          style={map ? { background: mapColor(map.ground) } : undefined}
        >
          {monthIndex !== null && map && camera && (
            <AuthMap monthIndex={monthIndex} map={map} camera={camera} route={route} progress={trip.progress} />
          )}
        </div>

        {/* As margens e a largura máxima das páginas do app (`AppFrame`). */}
        <div className="px-3.5 pb-5 min-[1100px]:px-[clamp(16px,2vw,48px)] min-[1100px]:pb-6">
          <div className="mx-auto -mt-16 flex w-full max-w-[480px] flex-col gap-3.5 min-[1100px]:mt-0 min-[1100px]:grid min-[1100px]:min-h-[calc(clamp(48.25rem,100svh,61.5rem)-1.5rem)] min-[1100px]:max-w-[1620px] min-[1100px]:grid-cols-[23.25rem_minmax(0,1fr)] min-[1100px]:grid-rows-[auto_1fr] min-[1100px]:gap-x-6 min-[1100px]:gap-y-0 min-[1100px]:pt-6">
            {/* No celular os botões ficam sobre o alto do mapa. */}
            <div className="absolute left-3.5 top-3.5 z-20 flex gap-2 min-[1100px]:relative min-[1100px]:left-0 min-[1100px]:top-0 min-[1100px]:col-span-2 min-[1100px]:justify-self-start">
              {corner ?? (
                <Link href={LANDING_PATH} className={CORNER_BUTTON}>
                  <ArrowLeft className="h-[18px] w-[18px]" aria-hidden />
                  Início
                </Link>
              )}
              <ThemeToggle className="h-12 w-12 shadow-float" />
            </div>

            {/* Do topo da janela até o card são 160px, como nos mapas das páginas do app. */}
            <div
              ref={cardRef}
              data-dense={isDense || undefined}
              className={cn(
                "auth-card lime-scope group/auth relative z-10 flex flex-col gap-[22px] rounded-[28px] px-[22px] py-[26px] shadow-float data-dense:gap-4 min-[1100px]:mt-22 min-[1100px]:self-start min-[1100px]:p-7 data-dense:min-[1100px]:py-6",
                MAP_SIDE_CARD_CLASS
              )}
            >
              <p className="flex items-center gap-2.5">
                <Logo />
                <span className="display text-[26px] font-bold leading-none">rumo</span>
              </p>
              <div className="flex flex-col gap-2">
                <h1 className="display text-balance text-[clamp(30px,8vw,38px)] font-bold leading-none group-data-dense/auth:text-[31px]">
                  {title}
                </h1>
                <p className="text-[15px] font-medium">{description}</p>
              </div>
              <div className="flex flex-1 flex-col">
                <AuthTripContext value={setTrip}>{children}</AuthTripContext>
              </div>
            </div>

            <AuthPromo
              ref={promoRef}
              route={route}
              map={month && map ? { month: capitalize(monthName(month)), place: map.name } : null}
              className={cn("relative min-[1100px]:self-end", MAP_BOTTOM_CARD_CLASS)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
