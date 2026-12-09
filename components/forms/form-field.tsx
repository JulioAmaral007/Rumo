import * as React from "react";

import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  /** A mensagem ganha o id `<htmlFor>-error`, para o campo apontar com `aria-describedby`. */
  error?: string;
  children: React.ReactNode;
  /** Ajustes do rótulo, como centralizá-lo sobre um campo grande. */
  labelClassName?: string;
}

export function FormField({ label, htmlFor, error, children, labelClassName }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className={cn("eyebrow mb-1.5 block", labelClassName)}>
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
