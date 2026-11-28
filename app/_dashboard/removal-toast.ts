import { toast } from "sonner";

/** Aviso de remoção/encerramento com "Desfazer". */
export function showRemovalToast<T>(
  message: string,
  snapshot: T,
  undo: (snapshot: T) => Promise<{ error?: string }>
): void {
  toast(message, {
    action: {
      label: "Desfazer",
      onClick: async () => {
        const result = await undo(snapshot);
        if (result.error) toast.error(result.error);
      },
    },
  });
}
