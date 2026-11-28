import { NextResponse, type NextRequest } from "next/server";

import { createClient } from "@/lib/supabase/server";

/** Encerra a sessão deste aparelho. Só por POST, para um link ou pré-carregamento não deslogar ninguém. */
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) console.error(error);

  // 303: o navegador segue com GET.
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
