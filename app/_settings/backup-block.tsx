"use client";

import { useRef, useState } from "react";
import { Download, Upload } from "lucide-react";
import { toast } from "sonner";

import { exportBackupAction, importBackupAction } from "@/actions/backup.actions";
import { Button } from "@/components/ui/button";
import { confirmAction } from "@/components/ui/confirm-dialog";
import { downloadFile } from "@/lib/download";
import { todayDateValue } from "@/lib/month";

import { SettingsBlock } from "./settings-section";

/** Baixar e importar o backup da conta, nas configurações das duas visões (pessoal e casa). */
export function BackupBlock() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [isImporting, setIsImporting] = useState(false);

  function handleExport() {
    try {
      const json = exportBackupAction();
      downloadFile(json, `rumo-backup-${todayDateValue()}.json`, "application/json");
      toast.success("Backup baixado.");
    } catch {
      toast.error("Não foi possível gerar o backup. Tente de novo.");
    }
  }

  async function handleChosen(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const confirmed = await confirmAction({
      title: "Importar este backup?",
      description:
        "Isso substitui na sua conta tudo o que o arquivo tiver: ganhos, gastos, valores guardados, ativos, treinos e casa. Não dá para desfazer: baixe um backup antes se quiser guardar o que existe agora.",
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
    <SettingsBlock title="Backup" description="Baixe uma cópia de vez em quando. Importar substitui tudo o que está na conta.">
      <Button variant="outline" onClick={handleExport}>
        <Download className="h-4 w-4" /> Baixar backup
      </Button>
      <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={isImporting}>
        <Upload className="h-4 w-4" /> Importar backup
      </Button>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={handleChosen} />
    </SettingsBlock>
  );
}
