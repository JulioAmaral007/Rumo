"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { Camera, ImageUp, Loader2, Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { receiptReadErrorSchema, receiptReadResponseSchema } from "@/schemas/receipt-photo.schema";
import { toReceiptDraft, type ReceiptDraft } from "@/services/receipt-photo.service";
import type { House } from "@/types/house";

import { ReceiptReview } from "./receipt-review";
import { shrinkPhoto } from "./shrink-photo";

const READ_ERROR = "Não consegui ler a nota. Confira a internet e tente de novo.";

interface ReceiptSheetProps {
  house: House;
  today: string;
  onDone: () => void;
}

interface Reading {
  draft: ReceiptDraft;
  used: number;
  limit: number;
}

/** Escanear a nota: tirar a foto (ou escolher da galeria), a IA lê, a pessoa confere e lança a compra. */
export function ReceiptSheet({ house, today, onDone }: ReceiptSheetProps) {
  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const requestRef = useRef<AbortController | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [isReading, setIsReading] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);
  const [error, setError] = useState<string | undefined>();

  // Fechar a janela no meio da leitura para o pedido (e a IA no servidor).
  useEffect(() => () => requestRef.current?.abort(), []);
  useEffect(() => (preview ? () => URL.revokeObjectURL(preview) : undefined), [preview]);

  async function read(file: File | undefined) {
    if (!file) return;
    setError(undefined);
    setIsReading(true);
    // Criado antes de reduzir a foto: "Cancelar" já vale nesse meio-tempo.
    const request = new AbortController();
    requestRef.current = request;
    const photo = await shrinkPhoto(file);
    if (request.signal.aborted) return;
    if (!photo) {
      requestRef.current = null;
      setIsReading(false);
      setError("Não consegui abrir essa foto. Tente tirar outra.");
      return;
    }
    setPreview(URL.createObjectURL(photo));

    const body = new FormData();
    body.append("photo", photo, "nota.jpg");
    try {
      const response = await fetch("/api/receipts", { method: "POST", body, signal: request.signal });
      const json: unknown = await response.json().catch(() => null);
      if (request.signal.aborted) return;
      const parsed = receiptReadResponseSchema.safeParse(json);
      if (parsed.success) {
        const { reading: result, used, limit } = parsed.data;
        setReading({ draft: toReceiptDraft(result, today), used, limit });
      } else {
        const message = receiptReadErrorSchema.safeParse(json);
        setError(message.success ? message.data.error : READ_ERROR);
      }
    } catch {
      if (!request.signal.aborted) setError(READ_ERROR);
    } finally {
      // Uma leitura cancelada não mexe na tela: outra pode já ter começado.
      if (requestRef.current === request) {
        requestRef.current = null;
        setIsReading(false);
      }
    }
  }

  function cancel() {
    requestRef.current?.abort();
    requestRef.current = null;
    setIsReading(false);
    setPreview(null);
  }

  function pick(input: HTMLInputElement | null) {
    if (!input) return;
    // Limpar deixa escolher a mesma foto de novo depois de um erro.
    input.value = "";
    input.click();
  }

  if (reading) {
    return (
      <ReceiptReview
        house={house}
        today={today}
        initialDraft={reading.draft}
        usage={reading}
        onBack={() => {
          setReading(null);
          setPreview(null);
        }}
        onDone={onDone}
      />
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <p className="text-[12.5px] leading-relaxed text-muted">
        Tire uma foto da nota inteira, esticada e bem iluminada. A IA lê o mercado, a data e os itens, e você confere tudo
        antes de virar uma compra na fatura.
      </p>

      {isReading ? (
        <div className="flex flex-col items-center gap-4 rounded-[20px] bg-sunken px-4 py-6 text-center" aria-live="polite">
          {preview && (
            <div className="relative h-48 w-36 overflow-hidden rounded-[12px] ring-1 ring-line">
              <Image src={preview} alt="A foto da nota" fill unoptimized className="object-cover" />
            </div>
          )}
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
            Lendo a nota…
          </p>
          <p className="text-[12px] text-faint">Nota longa pode levar até um minuto.</p>
          <Button variant="outline" onClick={cancel}>
            Cancelar
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button size="lg" onClick={() => pick(cameraRef.current)}>
            <Camera className="h-5 w-5" aria-hidden />
            Tirar foto
          </Button>
          <Button size="lg" variant="outline" onClick={() => pick(galleryRef.current)}>
            <ImageUp className="h-5 w-5" aria-hidden />
            Escolher da galeria
          </Button>
        </div>
      )}

      {/* O seletor de arquivo fica nativo, escondido atrás dos botões. `capture` abre a câmera direto no celular. */}
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => void read(event.target.files?.[0])}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        className="hidden"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => void read(event.target.files?.[0])}
      />

      {error && (
        <p role="alert" className="text-[12.5px] text-bad">
          {error}
        </p>
      )}

      <p className="flex items-start gap-2 text-[12px] leading-relaxed text-faint">
        <Sparkles className="mt-0.5 h-3.5 w-3.5 flex-none" aria-hidden />
        Cada leitura conta no limite diário de pedidos à IA desta conta. A foto não fica guardada.
      </p>
    </div>
  );
}
