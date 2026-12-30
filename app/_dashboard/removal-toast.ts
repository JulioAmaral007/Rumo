import { toast } from "sonner";

/** Aviso com "Desfazer": remoção, encerramento ou várias contas marcadas de uma vez. */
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
