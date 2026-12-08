import { signInSchema, type SignInInput } from "@/schemas/auth.schema";
import * as authService from "@/services/auth.service";

interface SignInActionState {
  error?: string;
  /** O e-mail ou a senha não conferem: a tela leva o cursor de volta à senha. */
  isWrongCredentials?: boolean;
}

export async function signInAction(input: SignInInput): Promise<SignInActionState> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await authService.signIn(parsed.data);
    return {};
  } catch (error) {
    console.error(error);
    return {
      error: authService.getSignInErrorMessage(error),
      isWrongCredentials: authService.isWrongCredentialsError(error),
    };
  }
}
