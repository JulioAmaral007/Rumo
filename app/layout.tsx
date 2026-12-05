import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";

import { Toaster } from "@/components/feedback/toaster";
import { AppHeader } from "@/components/layout/header";
import { AppDock } from "@/components/layout/mobile-dock";
import { PageChromeProvider } from "@/components/layout/page-chrome";
import { ConfirmHost } from "@/components/ui/confirm-dialog";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  variable: "--font-geist",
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
    <html lang="pt-BR" className={geist.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        {/*
          O cabeçalho e a barra do celular ficam aqui, montados uma vez: trocar de página só troca o que está entre
          eles. Cada página registra a própria ação de adicionar e os atalhos com `usePageChrome`.
        */}
        <PageChromeProvider>
          {/* A moldura em volta da página; no celular ela some, para os cards aproveitarem a largura. */}
          <div className="sm:px-[clamp(8px,1vw,16px)] sm:py-[clamp(8px,2vw,24px)]">
            <main className="mx-auto min-h-screen max-w-[1600px] overflow-x-clip px-3 pb-24 sm:min-h-[calc(100vh-48px)] sm:rounded-[36px] sm:border sm:border-line sm:bg-shell lg:max-w-[min(1600px,94vw)] sm:px-[clamp(16px,1.6vw,24px)] sm:pb-[clamp(16px,3vw,36px)]">
              <AppHeader />
              {children}
            </main>
          </div>
          <AppDock />
        </PageChromeProvider>
        <Toaster />
        <ConfirmHost />
      </body>
    </html>
  );
}
