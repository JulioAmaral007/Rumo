import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, JetBrains_Mono, Onest } from "next/font/google";

import { Toaster } from "@/components/feedback/toaster";
import { Header } from "@/components/layout/header";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  subsets: ["latin"],
  variable: "--font-bricolage",
});

const onest = Onest({
  subsets: ["latin"],
  variable: "--font-onest",
});

// Só nos rótulos dos cards, que aparecem depois do JavaScript: sem preload, ela não disputa
// banda com o que é preciso para mostrar a página.
const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  preload: false,
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f1f2f6" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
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
    <html lang="pt-BR" className={`${bricolage.variable} ${onest.variable} ${jetbrains.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Header />
        <main className="mx-auto min-h-screen max-w-[1840px] overflow-x-clip px-3 py-3 pb-24 sm:px-6 sm:pb-10 lg:px-10">
          {children}
        </main>
        <Toaster />
      </body>
    </html>
  );
}
