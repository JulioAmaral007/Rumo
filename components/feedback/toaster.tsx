"use client";

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { Toaster as Sonner, type ToasterProps } from "sonner";

// Cada tipo ganha um ícone dentro de uma pastilha colorida: a cor só reforça, o ícone e o texto dizem o que houve.
const TYPE_ICON_TONES = [
  "group-data-[type=success]/toast:bg-lime-soft group-data-[type=success]/toast:text-good",
  "group-data-[type=error]/toast:bg-bad/15 group-data-[type=error]/toast:text-bad",
  "group-data-[type=warning]/toast:bg-bad/15 group-data-[type=warning]/toast:text-bad",
].join(" ");

// Mesma linguagem dos cards e do dock: superfície, borda de 1px, cantos grandes e a sombra dos elementos flutuantes.
const TOAST_CLASS_NAMES = {
  toast:
    "group/toast flex w-full items-center gap-3 rounded-[20px] border border-line bg-surface p-3 pr-3.5 font-sans text-ink shadow-pop",
  icon: `m-0 grid size-9 shrink-0 place-items-center rounded-full bg-raised text-muted ${TYPE_ICON_TONES}`,
  content: "min-w-0 flex-1",
  title: "text-[13px] font-medium leading-snug text-ink",
  description: "mt-0.5 text-[12.5px] leading-snug text-muted",
  // Botão de 36px com a área de toque estendida até 44px.
  actionButton:
    "relative ml-auto h-9 shrink-0 cursor-pointer rounded-full bg-ink px-4 text-[12.5px] font-semibold text-on-ink after:absolute after:-inset-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink",
  cancelButton:
    "relative h-9 shrink-0 cursor-pointer rounded-full bg-raised px-4 text-[12.5px] font-semibold text-ink after:absolute after:-inset-1",
};

function Toaster(props: ToasterProps) {
  return (
    <Sonner
      position="bottom-right"
      // Na tela larga, o aviso acompanha a margem lateral da página; no celular, fica acima da barra de páginas.
      offset={{ right: "clamp(16px, 2vw, 48px)", bottom: 24 }}
      mobileOffset={{ right: 16, left: 16, bottom: 84 }}
      className="toaster font-sans"
      toastOptions={{ unstyled: true, classNames: TOAST_CLASS_NAMES }}
      icons={{
        success: <CircleCheckIcon className="size-[18px]" />,
        info: <InfoIcon className="size-[18px]" />,
        warning: <TriangleAlertIcon className="size-[18px]" />,
        error: <OctagonXIcon className="size-[18px]" />,
        loading: <Loader2Icon className="size-[18px] animate-spin" />,
      }}
      {...props}
    />
  );
}

export { Toaster };
