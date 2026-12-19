"use client";

import { useState } from "react";
import { Camera, ClipboardPaste, ExternalLink, Link2, Loader2, ScanLine, ShieldCheck } from "lucide-react";
import { z } from "zod";

import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { dayLabel } from "@/lib/month";
import { parsedReceiptSchema, type ParsedReceipt } from "@/schemas/house.schema";
import { findReceiptByKey } from "@/services/receipt-metrics.service";
import { parseReceiptUrl } from "@/services/receipt-parser.service";
import type { House } from "@/types/house";

import { QrReader } from "./qr-reader";
import { ReceiptReview } from "./receipt-review";

const responseSchema = z.object({ receipt: parsedReceiptSchema });
const errorSchema = z.object({ error: z.string(), code: z.literal("verification").optional() });
const READ_ERROR = "Não consegui ler a nota. Confira a internet e tente de novo.";

interface ReceiptSheetProps {
  house: House;
  onDone: () => void;
}

/** Ler uma NFC-e: câmera no QR code (ou o link colado), conferir os itens e lançar a compra. */
export function ReceiptSheet({ house, onDone }: ReceiptSheetProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [link, setLink] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [receipt, setReceipt] = useState<ParsedReceipt | null>(null);
  const [error, setError] = useState<string | undefined>();
  /** O QR code que caiu na verificação do site: a pessoa abre no navegador e cola o endereço da página dos itens. */
  const [verifyLink, setVerifyLink] = useState<string | null>(null);

  async function read(text: string) {
    setIsScanning(false);
    setError(undefined);
    // A conferência local poupa uma ida ao servidor quando o QR não é de uma nota de SC.
    const parsedLink = parseReceiptUrl(text);
    if (!parsedLink) {
      setError("Esse QR code ou link não é de uma nota fiscal de Santa Catarina.");
      return;
    }
    // O QR code do cupom já traz a chave: nota repetida é avisada sem passar pelo site.
    const known = parsedLink.kind === "qr" ? findReceiptByKey(house.receipts, parsedLink.accessKey) : undefined;
    if (known) {
      setError(`Essa nota, de ${dayLabel(known.date)}, já foi lançada.`);
      return;
    }
    setIsReading(true);
    try {
      const response = await fetch("/api/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: text }),
      });
      const body: unknown = await response.json().catch(() => null);
      const parsed = responseSchema.safeParse(body);
      if (parsed.success) {
        setVerifyLink(null);
        setReceipt(parsed.data.receipt);
      } else {
        const message = errorSchema.safeParse(body);
        if (message.success && message.data.code === "verification") setVerifyLink(text.trim());
        else setError(message.success ? message.data.error : READ_ERROR);
      }
    } catch {
      setError(READ_ERROR);
    } finally {
      setIsReading(false);
    }
  }

  /** Lê o link copiado e já busca a nota: no celular, colar num campo é mais trabalhoso do que um toque. */
  async function pasteAndRead() {
    let text = "";
    try {
      text = (await navigator.clipboard.readText()).trim();
    } catch {
      // Sem permissão ou navegador sem suporte: o campo continua ali.
    }
    if (!text) {
      setError("Não consegui pegar o que foi copiado. Segure no campo abaixo e escolha Colar.");
      return;
    }
    setLink(text);
    await read(text);
  }

  if (receipt) {
    return <ReceiptReview house={house} receipt={receipt} onBack={() => setReceipt(null)} onDone={onDone} />;
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[13px] leading-relaxed text-muted">
        Aponte a câmera para o QR code do cupom fiscal. Os itens vêm direto do site da Fazenda de Santa Catarina e viram
        uma compra na fatura, com as métricas do mercado.
      </p>

      {isScanning ? (
        <>
          <QrReader
            onRead={read}
            onProblem={(message) => {
              setIsScanning(false);
              setError(message);
            }}
          />
          <Button variant="outline" onClick={() => setIsScanning(false)}>
            Fechar a câmera
          </Button>
        </>
      ) : (
        <Button
          size="lg"
          onClick={() => {
            setError(undefined);
            setIsScanning(true);
          }}
          disabled={isReading}
        >
          <Camera className="h-5 w-5" aria-hidden />
          Abrir a câmera
        </Button>
      )}

      {verifyLink && (
        <div className="flex flex-col gap-3 rounded-[16px] bg-sunken px-4 py-3.5 text-[13px] leading-relaxed text-muted">
          <p className="flex items-start gap-2 text-ink">
            <ShieldCheck className="mt-0.5 h-4 w-4 flex-none" aria-hidden />
            A Fazenda pede uma verificação de segurança antes de mostrar essa nota, e o app não pode fazer isso por você.
          </p>
          <p>
            Abra a nota no site, espere aparecer a lista de produtos e copie o endereço da página. Depois, volte aqui e
            toque em “Colar e ler”.
          </p>
          {/* Link de verdade, e não `window.open` depois da resposta: fora de um toque, o navegador bloquearia a aba. */}
          <a
            href={verifyLink}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-lime px-[18px] text-[14px] font-medium text-on-lime transition-[filter,transform] hover:brightness-95 active:scale-[0.98]"
          >
            <ExternalLink className="h-4 w-4" aria-hidden />
            Abrir no site da Fazenda
          </a>
        </div>
      )}

      <form
        className="flex flex-col gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          void read(link);
        }}
      >
        <FormField label="Ou cole o link da nota" htmlFor="receipt-link">
          <Input
            id="receipt-link"
            icon={Link2}
            value={link}
            onChange={(event) => setLink(event.target.value)}
            placeholder="https://sat.sef.sc.gov.br/…"
            inputMode="url"
            autoComplete="off"
            aria-describedby={error ? "receipt-link-error" : undefined}
          />
        </FormField>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={() => void pasteAndRead()} disabled={isReading}>
            <ClipboardPaste className="h-4 w-4" aria-hidden />
            Colar e ler
          </Button>
          <Button type="submit" variant="outline" disabled={isReading || link.trim() === ""}>
            {isReading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ScanLine className="h-4 w-4" aria-hidden />}
            {isReading ? "Lendo…" : "Ler a nota"}
          </Button>
        </div>
      </form>

      {error && (
        <p id="receipt-link-error" role="alert" className="text-[13px] text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
