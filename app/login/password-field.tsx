"use client";

import { useState, type ComponentProps, type FocusEvent, type KeyboardEvent } from "react";
import { Eye, EyeOff, Lock } from "lucide-react";

import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";

const CAPS_LOCK_ID = "password-caps-lock";

interface PasswordFieldProps extends Pick<ComponentProps<"input">, "name" | "onChange" | "onBlur" | "ref"> {
  error?: string;
  /** A mensagem do formulário, quando o servidor recusou o e-mail ou a senha. */
  rejectedById?: string;
}

/** A senha do login: dá para conferir o que foi digitado, e avisa quando o Caps Lock está ligado. */
export function PasswordField({ error, rejectedById, onBlur, ...inputProps }: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isCapsLockOn, setIsCapsLockOn] = useState(false);
  const ToggleIcon = isVisible ? EyeOff : Eye;
  const toggleLabel = isVisible ? "Ocultar senha" : "Mostrar senha";

  // O navegador só informa o Caps Lock junto de uma tecla.
  function checkCapsLock(event: KeyboardEvent<HTMLInputElement>) {
    setIsCapsLockOn(event.getModifierState("CapsLock"));
  }

  function handleBlur(event: FocusEvent<HTMLInputElement>) {
    setIsCapsLockOn(false);
    void onBlur?.(event);
  }

  const describedBy = [error && "password-error", isCapsLockOn && CAPS_LOCK_ID, rejectedById].filter(Boolean).join(" ");

  return (
    <FormField label="Senha" htmlFor="password" error={error}>
      <Input
        id="password"
        type={isVisible ? "text" : "password"}
        icon={Lock}
        autoComplete="current-password"
        // Com a senha à mostra, o teclado não pode corrigir nem pôr maiúscula sozinho.
        autoCapitalize="none"
        autoCorrect="off"
        spellCheck={false}
        aria-invalid={Boolean(error || rejectedById)}
        aria-describedby={describedBy || undefined}
        onKeyDown={checkCapsLock}
        onKeyUp={checkCapsLock}
        onBlur={handleBlur}
        trailing={
          <button
            type="button"
            // Sem isto o toque tira o cursor do campo e fecha o teclado do celular.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setIsVisible((visible) => !visible)}
            aria-label={toggleLabel}
            aria-controls="password"
            title={toggleLabel}
            className="-mr-3 flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full text-faint transition-colors hover:text-ink"
          >
            <ToggleIcon className="h-[18px] w-[18px]" aria-hidden />
          </button>
        }
        {...inputProps}
      />
      {isCapsLockOn && (
        <p id={CAPS_LOCK_ID} role="status" className="mt-1.5 text-[12.5px] text-bad">
          Caps Lock está ligado
        </p>
      )}
    </FormField>
  );
}
