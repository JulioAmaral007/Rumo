"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { exportBackupAction, importBackupAction } from "@/actions/backup.actions";
import { Button } from "@/components/ui/button";
import { toDateInputValue } from "@/lib/month";

/**
 * Os dados ficam só neste navegador: o backup em arquivo é a cópia de segurança
 * e o jeito de levar os gastos para outro aparelho.
 */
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

    const confirmed = window.confirm(
      "Importar este backup substitui os ganhos e TODOS os gastos salvos neste navegador. Continuar?"
    );
    if (!confirmed) return;

    setIsImporting(true);
    try {
      const result = importBackupAction(await file.text());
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
    <footer className="flex flex-col items-center gap-2 pt-1 text-center sm:flex-row sm:justify-between sm:text-left">
      <p className="text-[12px] text-muted">
        Seus dados ficam salvos só neste navegador. Baixe um backup de vez em quando.
      </p>
      <div className="flex gap-1">
        <Button variant="ghost" size="sm" onClick={handleExport}>
          <Download className="h-4 w-4" /> Baixar backup
        </Button>
        <Button variant="ghost" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isImporting}>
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
