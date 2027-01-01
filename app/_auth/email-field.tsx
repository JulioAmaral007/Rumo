"use client";

import type { ComponentProps } from "react";

import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";

import { AUTH_FIELD_CLASS, AUTH_LABEL_CLASS } from "./field-styles";

interface EmailFieldProps extends Pick<ComponentProps<"input">, "name" | "onChange" | "onBlur" | "ref"> {
  error?: string;
  /** A mensagem do formulário, quando o servidor recusou o e-mail ou a senha. */
  rejectedById?: string;
}

/** O e-mail do login e do cadastro. */
export function EmailField({ error, rejectedById, ...inputProps }: EmailFieldProps) {
  const describedBy = [error && "email-error", rejectedById].filter(Boolean).join(" ");

  return (
    <FormField label="E-mail" htmlFor="email" error={error} labelClassName={AUTH_LABEL_CLASS}>
      <Input
        id="email"
        type="email"
        wrapperClassName={AUTH_FIELD_CLASS}
        inputMode="email"
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        aria-invalid={Boolean(error || rejectedById)}
        aria-describedby={describedBy || undefined}
        {...inputProps}
      />
    </FormField>
  );
}
