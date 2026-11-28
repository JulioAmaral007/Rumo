import { signInSchema, type SignInInput } from "@/schemas/auth.schema";
import * as authService from "@/services/auth.service";

export async function signInAction(input: SignInInput): Promise<{ error?: string }> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await authService.signIn(parsed.data);
    return {};
  } catch (error) {
    console.error(error);
    return { error: authService.getSignInErrorMessage(error) };
  }
}
