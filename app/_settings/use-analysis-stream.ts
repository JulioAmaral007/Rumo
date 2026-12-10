"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { analysisStreamEventSchema } from "@/schemas/analysis.schema";

export type AnalysisStatus = "idle" | "preparing" | "thinking" | "writing" | "done" | "incomplete" | "stopped" | "error";

export interface AnalysisUsage {
  used: number;
  limit: number;
}

const ERROR_BY_STATUS: Record<number, string> = {
  401: "Sua sessão expirou. Entre de novo para pedir a análise.",
  429: "As análises de hoje acabaram. Amanhã tem mais.",
  503: "A análise com IA não está disponível agora. Confira a chave da OpenAI e o limite diário no banco.",
};
const GENERIC_ERROR = "Não foi possível fazer a análise. Tente de novo em instantes.";

function readUsage(headers: Headers): AnalysisUsage | null {
  const used = Number(headers.get("X-Analyses-Used"));
  const limit = Number(headers.get("X-Analyses-Limit"));
  return Number.isInteger(used) && Number.isInteger(limit) && limit > 0 ? { used, limit } : null;
}

/**
 * Pede a análise a `/api/analysis` e acompanha a resposta enquanto ela chega. O texto não é guardado: fechar a janela
 * descarta, e desistir (ou fechar) interrompe a geração no servidor.
 */
export function useAnalysisStream() {
  const [status, setStatus] = useState<AnalysisStatus>("idle");
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [usage, setUsage] = useState<AnalysisUsage | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const start = useCallback(async (buildPrompt: () => Promise<string>) => {
    abortRef.current?.abort();
    const abort = new AbortController();
    abortRef.current = abort;
    setText("");
    setError(null);
    setStatus("preparing");

    let received = "";
    let finished: AnalysisStatus | null = null;
    try {
      const prompt = await buildPrompt();
      if (abort.signal.aborted) return;
      setStatus("thinking");

      const response = await fetch("/api/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal: abort.signal,
      });
      if (!response.ok || !response.body) {
        setError(ERROR_BY_STATUS[response.status] ?? GENERIC_ERROR);
        setStatus("error");
        return;
      }
      setUsage(readUsage(response.headers));

      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += value;
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          if (line.trim() === "") continue;
          const event = analysisStreamEventSchema.safeParse(JSON.parse(line));
          if (!event.success) continue;
          if (event.data.type === "delta") {
            received += event.data.text;
            setText(received);
            setStatus("writing");
          } else if (event.data.type === "done") {
            finished = event.data.status === "completed" ? "done" : "incomplete";
          } else {
            finished = "error";
          }
        }
      }

      if (finished === "error" || finished === null) {
        // Sem o fim avisado, a conexão caiu no meio: o que chegou fica, mas não é a resposta inteira.
        setError(received ? "A resposta parou no meio. O que chegou está abaixo." : GENERIC_ERROR);
        setStatus("error");
      } else {
        setStatus(finished);
      }
    } catch (caught: unknown) {
      if (abort.signal.aborted) return;
      console.error("[analysis:stream]", caught);
      setError(received ? "A resposta parou no meio. O que chegou está abaixo." : GENERIC_ERROR);
      setStatus("error");
    } finally {
      if (abortRef.current === abort) abortRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setStatus("stopped");
  }, []);

  return { status, text, error, usage, start, stop };
}
