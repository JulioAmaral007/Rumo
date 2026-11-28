/** Endereço e chave publicável do projeto no Supabase. Os dois podem ir para o navegador. */
export function getSupabaseEnv(): { url: string; key: string } {
  // Lidas por extenso: é assim que o Next as embute no código do navegador.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error("Defina NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY no .env.local.");
  }
  return { url, key };
}
