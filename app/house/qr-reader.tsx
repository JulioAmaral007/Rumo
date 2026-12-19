"use client";

import { useEffect, useRef } from "react";

interface QrReaderProps {
  /** Chamado uma vez, com o texto do primeiro QR code lido. A câmera para; quem usa decide se abre de novo. */
  onRead: (text: string) => void;
  /** A câmera não abriu (sem permissão, sem câmera, página sem HTTPS). */
  onProblem: (message: string) => void;
}

/** O lado maior da imagem analisada: reduzida, a leitura é rápida e o QR de um cupom continua legível. */
const MAX_SIDE = 720;
/** Quadros analisados por segundo: o suficiente para ler na hora, sem esquentar o celular. */
const SCANS_PER_SECOND = 8;

const CAMERA_PROBLEM = "Não consegui abrir a câmera. Libere o acesso no navegador ou cole o link da nota.";

/** A câmera traseira com a leitura de QR code (jsQR, carregado só quando o leitor abre). */
export function QrReader({ onRead, onProblem }: QrReaderProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const callbacks = useRef({ onRead, onProblem });

  useEffect(() => {
    callbacks.current = { onRead, onProblem };
  });

  useEffect(() => {
    let stream: MediaStream | null = null;
    let frame = 0;
    let isCancelled = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) return callbacks.current.onProblem(CAMERA_PROBLEM);
      let camera: MediaStream;
      try {
        camera = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" } },
          audio: false,
        });
      } catch {
        if (!isCancelled) callbacks.current.onProblem(CAMERA_PROBLEM);
        return;
      }
      const video = videoRef.current;
      // Fechado enquanto o navegador pedia a permissão: a limpeza já rodou sem a câmera, então ela para aqui.
      if (isCancelled || !video) {
        camera.getTracks().forEach((track) => track.stop());
        return;
      }

      stream = camera;
      video.srcObject = camera;
      await video.play().catch(() => undefined);
      const { default: readQrCode } = await import("jsqr");
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d", { willReadFrequently: true });
      let lastScan = 0;

      const scan = (time: number) => {
        if (isCancelled) return;
        if (context && video.readyState === video.HAVE_ENOUGH_DATA && time - lastScan >= 1000 / SCANS_PER_SECOND) {
          lastScan = time;
          const scale = Math.min(1, MAX_SIDE / Math.max(video.videoWidth, video.videoHeight));
          canvas.width = Math.round(video.videoWidth * scale);
          canvas.height = Math.round(video.videoHeight * scale);
          context.drawImage(video, 0, 0, canvas.width, canvas.height);
          const image = context.getImageData(0, 0, canvas.width, canvas.height);
          const code = readQrCode(image.data, image.width, image.height, { inversionAttempts: "dontInvert" });
          if (code?.data) return callbacks.current.onRead(code.data);
        }
        frame = requestAnimationFrame(scan);
      };
      frame = requestAnimationFrame(scan);
    }

    void start();
    return () => {
      isCancelled = true;
      cancelAnimationFrame(frame);
      stream?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[20px] bg-sunken">
      {/* `muted` e `playsInline`: sem eles o iPhone abre o vídeo em tela cheia ou nem toca. */}
      <video ref={videoRef} muted playsInline className="h-full w-full object-cover" aria-label="Câmera lendo o QR code da nota" />
      <span
        aria-hidden
        className="pointer-events-none absolute inset-[18%] rounded-[24px] border-2 border-dashed border-lime/80"
      />
    </div>
  );
}
