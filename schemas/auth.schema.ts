import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
/** O teto do Supabase (bcrypt). */
const PASSWORD_MAX_LENGTH = 72;

const email = z.string().trim().pipe(z.email("Informe um e-mail válido"));

/** Só o necessário para entrar: quem confere a senha é o Supabase. */
export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Informe a senha"),
});

/** A senha é repetida porque não há tela de recuperação: um erro de digitação deixaria a conta sem entrada. */
export const signUpSchema = z
  .object({
    email,
    password: z
      .string()
      .min(PASSWORD_MIN_LENGTH, `Use pelo menos ${PASSWORD_MIN_LENGTH} caracteres`)
      .max(PASSWORD_MAX_LENGTH, `Use no máximo ${PASSWORD_MAX_LENGTH} caracteres`),
    passwordConfirmation: z.string().min(1, "Repita a senha"),
  })
  .refine(({ password, passwordConfirmation }) => password === passwordConfirmation, {
    path: ["passwordConfirmation"],
    message: "As senhas não são iguais",
  });

export const onboardingSchema = z.object({
  mode: z.enum(["personal", "house"], "Escolha uma das opções"),
});

export type SignInInput = z.infer<typeof signInSchema>;
export type SignUpInput = z.infer<typeof signUpSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
