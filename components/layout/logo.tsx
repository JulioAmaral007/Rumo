import { cn } from "@/lib/utils";

interface LogoProps {
  className?: string;
}

/** Marca do Rumo: uma bússola, com a agulha apontando para o nordeste. */
export function Logo({ className }: LogoProps) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden className={cn("h-8 w-8 text-ink", className)}>
      <circle cx="16" cy="16" r="14" stroke="currentColor" strokeWidth="1.6" />
      <path d="M21.66 10.34L18.12 18.12L13.88 13.88Z" fill="currentColor" />
      <path d="M10.34 21.66L18.12 18.12L13.88 13.88Z" fill="var(--surplus)" />
    </svg>
  );
}
