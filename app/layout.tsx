import type { Metadata, Viewport } from "next";
import { Fustat } from "next/font/google";

import { Toaster } from "@/components/feedback/toaster";
import { AppHeader } from "@/components/layout/header";
import { AppDock } from "@/components/layout/mobile-dock";
import { PageChromeProvider } from "@/components/layout/page-chrome";
import { ConfirmHost } from "@/components/ui/confirm-dialog";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const fustat = Fustat({
  subsets: ["latin"],
  variable: "--font-fustat",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#eef1ea" },
    { media: "(prefers-color-scheme: dark)", color: "#070f0c" },
  ],
};

export const metadata: Metadata = {
  title: "Rumo",
  description: "Seus gastos fixos, parcelados e avulsos, neste mês e nos próximos.",
  icons: {
    icon: [
      { url: "/assets/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/assets/favicon-64.png", sizes: "64x64", type: "image/png" },
      { url: "/assets/favicon-256.png", sizes: "256x256", type: "image/png" },
    ],
    apple: { url: "/assets/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // `suppressHydrationWarning`: o script abaixo pode pôr `data-theme` no <html> antes de o React hidratar.
    <html lang="pt-BR" className={fustat.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        {/*
          O cabeçalho e a barra do celular ficam aqui, montados uma vez: trocar de página só troca o que está entre
          eles. Cada página registra a própria ação de adicionar e os atalhos com `usePageChrome`.
        */}
        <PageChromeProvider>
          {/*
            Sem moldura atrás dos cards (pedido do dono): os cards ficam direto sobre o fundo. O cabeçalho e as páginas
            param em 1440px e se centram: além disso os cards esticam demais. Quantas colunas cabem é com a grade de cada
            página (`lib/board.ts`).
          */}
          <main className="min-h-screen overflow-x-clip px-3 pb-24 sm:px-[clamp(16px,2vw,48px)] sm:pb-[clamp(16px,3vw,40px)]">
            <div className="mx-auto w-full max-w-[1440px]">
              <AppHeader />
              {children}
            </div>
          </main>
          <AppDock />
        </PageChromeProvider>
        <Toaster />
        <ConfirmHost />
      </body>
    </html>
  );
}
