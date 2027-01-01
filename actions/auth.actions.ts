import {
  onboardingSchema,
  signInSchema,
  signUpSchema,
  type OnboardingInput,
  type SignInInput,
  type SignUpInput,
} from "@/schemas/auth.schema";
import * as authService from "@/services/auth.service";

const INVALID_DATA = "Dados inválidos";

interface SignInActionState {
  error?: string;
  /** O e-mail ou a senha não conferem: a tela leva o cursor de volta à senha. */
  isWrongCredentials?: boolean;
}

interface SignUpActionState {
  error?: string;
  /** A conta foi criada, mas só entra depois do link enviado por e-mail. */
  needsConfirmation?: boolean;
}

export async function signInAction(input: SignInInput): Promise<SignInActionState> {
  const parsed = signInSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? INVALID_DATA };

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

export async function signUpAction(input: SignUpInput): Promise<SignUpActionState> {
  const parsed = signUpSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? INVALID_DATA };

  try {
    return await authService.signUp(parsed.data);
  } catch (error) {
    console.error(error);
    return { error: authService.getSignUpErrorMessage(error) };
  }
}

export async function completeOnboardingAction(input: OnboardingInput): Promise<{ error?: string }> {
  const parsed = onboardingSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? INVALID_DATA };

  try {
    await authService.completeOnboarding(parsed.data.mode);
    return {};
  } catch (error) {
    console.error(error);
    return { error: authService.getOnboardingErrorMessage(error) };
  }
}
