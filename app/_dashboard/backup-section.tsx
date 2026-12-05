"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { exportBackupAction, importBackupAction } from "@/actions/backup.actions";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { toDateInputValue } from "@/lib/month";

/** Os dados ficam na conta; o backup em arquivo é uma cópia que é sua. */
export function BackupSection() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  function handleExport() {
    try {
      const json = exportBackupAction();
      const url = URL.createObjectURL(new Blob([json], { type: "application/json" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = `rumo-backup-${toDateInputValue(new Date())}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Backup baixado.");
    } catch {
      toast.error("Não foi possível gerar o backup. Tente de novo.");
    }
  }

  async function handleFileChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const confirmed = await confirmAction({
      title: "Importar este backup?",
      description:
        "Isso substitui os ganhos, TODOS os gastos, os valores guardados, os ativos e os treinos (se o arquivo tiver) salvos na sua conta. Não dá para desfazer: baixe um backup antes se quiser guardar o que existe agora.",
      confirmLabel: "Substituir tudo",
      tone: "danger",
    });
    if (!confirmed) return;

    setIsImporting(true);
    try {
      const result = await importBackupAction(await file.text());
      if (result.error) {
        toast.error(result.error);
        return;
      }
      toast.success("Backup importado.");
    } catch {
      toast.error("Não foi possível ler o arquivo. Confira se é um backup do Rumo.");
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <footer className="mt-6 flex flex-col items-center gap-4 pt-4 text-center sm:mt-10 sm:flex-row sm:justify-between sm:pt-6 sm:text-left">
      <p className="max-w-[46ch] text-[13px] text-muted">
        Seus dados ficam salvos na sua conta. Baixe um backup de vez em quando.
      </p>
      <div className="flex flex-wrap justify-center gap-2.5">
        <Button variant="outline" onClick={handleExport}>
          <Download className="h-4 w-4" /> Baixar backup
        </Button>
        <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={isImporting}>
          <Upload className="h-4 w-4" /> Importar
        </Button>
        <input
          ref={fileInputRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={handleFileChosen}
        />
      </div>
    </footer>
  );
}
