import { z } from "zod";

/** Só o necessário para entrar: as regras da senha são as do Supabase, onde o usuário é criado. */
export const signInSchema = z.object({
  email: z.string().trim().pipe(z.email("Informe um e-mail válido")),
  password: z.string().min(1, "Informe a senha"),
});

export type SignInInput = z.infer<typeof signInSchema>;
