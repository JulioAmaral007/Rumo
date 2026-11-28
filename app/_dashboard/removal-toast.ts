import { toast } from "sonner";

import type { ExpenseActionState } from "@/actions/expense.actions";
import type { RemovalSnapshot } from "@/services/expense.service";

/** Aviso de remoção/encerramento com "Desfazer". */
export function showRemovalToast(
  message: string,
  snapshot: RemovalSnapshot,
  undo: (snapshot: RemovalSnapshot) => ExpenseActionState
): void {
  toast(message, {
    action: {
      label: "Desfazer",
      onClick: () => {
        const result = undo(snapshot);
        if (result.error) toast.error(result.error);
      },
    },
  });
}
