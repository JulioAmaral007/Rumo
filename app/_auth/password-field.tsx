"use client";

import { useState, type ComponentProps, type FocusEvent, type KeyboardEvent } from "react";
import { Eye, EyeOff } from "lucide-react";

import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";

import { AUTH_FIELD_CLASS, AUTH_LABEL_CLASS } from "./field-styles";

interface PasswordFieldProps extends Pick<ComponentProps<"input">, "name" | "onChange" | "onBlur" | "ref"> {
  id?: string;
  label?: string;
  /** `new-password` no cadastro, para o navegador oferecer uma senha nova em vez de preencher a antiga. */
  autoComplete?: "current-password" | "new-password";
  /** O que a senha precisa ter, dito antes de errar. */
  hint?: string;
  error?: string;
  /** A mensagem do formulário, quando o servidor recusou o e-mail ou a senha. */
  rejectedById?: string;
}

/** A senha do login e do cadastro: dá para conferir o que foi digitado, e avisa quando o Caps Lock está ligado. */
export function PasswordField({
  id = "password",
  label = "Senha",
  autoComplete = "current-password",
  hint,
  error,
  rejectedById,
  onBlur,
  ...inputProps
}: PasswordFieldProps) {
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

  const capsLockId = `${id}-caps-lock`;
  const hintId = `${id}-hint`;
  const describedBy = [error ? `${id}-error` : hint && hintId, isCapsLockOn && capsLockId, rejectedById].filter(Boolean).join(" ");

  return (
    <FormField label={label} htmlFor={id} error={error} labelClassName={AUTH_LABEL_CLASS}>
      <Input
        id={id}
        type={isVisible ? "text" : "password"}
        wrapperClassName={AUTH_FIELD_CLASS}
        autoComplete={autoComplete}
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
            aria-controls={id}
            title={toggleLabel}
            className="-mr-3 flex h-11 w-11 flex-none cursor-pointer items-center justify-center rounded-full text-ink transition-colors hover:bg-raised"
          >
            <ToggleIcon className="h-[18px] w-[18px]" aria-hidden />
          </button>
        }
        {...inputProps}
      />
      {hint && !error && (
        <p id={hintId} className="mt-1.5 text-[14px] text-ink">
          {hint}
        </p>
      )}
      {isCapsLockOn && (
        <p id={capsLockId} role="status" className="mt-1.5 text-[12px] text-bad">
          Caps Lock está ligado
        </p>
      )}
    </FormField>
  );
}
