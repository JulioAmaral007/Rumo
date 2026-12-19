import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Endereços da rede local de onde o `npm run dev` pode ser aberto (ex.: o celular no mesmo Wi-Fi). Sem isso o Next 16
 * bloqueia os recursos de desenvolvimento (hot reload) vindos de outro host. Só vale em dev; se o roteador trocar o IP
 * do computador, atualize aqui.
 */
const DEV_LAN_HOSTS = ["192.168.3.10"];

/** O navegador só fala com o próprio site e com o Supabase (Auth e Postgres, incluindo o realtime por wss). */
function supabaseOrigins(): string[] {
  try {
    const { origin, host } = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "");
    return [origin, `wss://${host}`];
  } catch {
    // Sem a variável o app nem sobe (`proxy.ts` lança); este valor só evita quebrar a leitura do config.
    return ["https://*.supabase.co", "wss://*.supabase.co"];
  }
}

/**
 * A brapi é chamada só pelo servidor (`app/api/*`), então não entra aqui. Os scripts em linha do Next
 * (hidratação) e o do tema (`THEME_INIT_SCRIPT`) pedem `'unsafe-inline'`: trocar isso por nonce obriga as
 * páginas a serem dinâmicas e precisa de teste de `build` + `start` — fica como passo futuro. O resto da
 * política (quem pode embutir o app, para onde formulários e conexões vão, `<base>`, `<object>`) já vale.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self'",
  `connect-src 'self' ${supabaseOrigins().join(" ")}${isDev ? ` ws://localhost:* ws://127.0.0.1:*${DEV_LAN_HOSTS.map((host) => ` ws://${host}:*`).join("")}` : ""}`,
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Para navegadores que ainda não leem `frame-ancestors`.
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // A câmera é só da própria página: "Escanear nota" (`receipt-sheet.tsx`) abre a câmera para a foto da nota.
  { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // A Vercel já põe HSTS na borda; repetir aqui cobre outro host. Só em produção (HTTPS).
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  allowedDevOrigins: DEV_LAN_HOSTS,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
