import Link from "next/link";

interface AuthSwitchProps {
  question: string;
  href: string;
  label: string;
}

/** A troca entre entrar e criar conta, ao pé do formulário. */
export function AuthSwitch({ question, href, label }: AuthSwitchProps) {
  return (
    <p className="mt-auto text-center text-[15px] text-ink">
      {question}{" "}
      <Link href={href} className="inline-flex min-h-11 items-center font-bold text-ink underline underline-offset-4">
        {label}
      </Link>
    </p>
  );
}
