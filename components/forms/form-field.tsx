import * as React from "react";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  /** A mensagem ganha o id `<htmlFor>-error`, para o campo apontar com `aria-describedby`. */
  error?: string;
  children: React.ReactNode;
}

export function FormField({ label, htmlFor, error, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="eyebrow mb-1.5 block">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="mt-1.5 text-[12.5px] text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
