import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

interface AuthSubmitProps {
  isBusy: boolean;
  label: string;
  busyLabel: string;
  disabled?: boolean;
}

/** O botão principal das telas de entrada. */
export function AuthSubmit({ isBusy, label, busyLabel, disabled = false }: AuthSubmitProps) {
  return (
    <Button
      type="submit"
      variant="ink"
      size="lg"
      className="mt-1.5 h-16 flex-none w-full rounded-[18px] text-[18px] font-bold disabled:opacity-40 group-data-dense/auth:h-[54px]"
      disabled={isBusy || disabled}
    >
      {isBusy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
      {isBusy ? busyLabel : label}
    </Button>
  );
}
