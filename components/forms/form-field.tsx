import * as React from "react";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  error?: string;
  children: React.ReactNode;
}

export function FormField({ label, htmlFor, error, children }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1 block text-[12px] font-medium text-muted">
        {label}
      </label>
      {children}
      {error && <p className="mt-1 text-[12px] text-bad">{error}</p>}
    </div>
  );
}
