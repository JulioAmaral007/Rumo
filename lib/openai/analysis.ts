/**
 * A análise da carteira pela OpenAI (Responses API), só no servidor: a chave nunca vai ao navegador. O texto volta aos
 * pedaços, como NDJSON (`AnalysisStreamEvent`), para a resposta aparecer enquanto é escrita.
 */
import "server-only";

import OpenAI from "openai";

import { IN_APP_INSTRUCTIONS } from "@/lib/analysis/investment-prompt";
import type { createClient } from "@/lib/supabase/server";
import type { AnalysisStreamEvent } from "@/schemas/analysis.schema";

/** O modelo equilibrado da OpenAI; `OPENAI_MODEL` troca (o `gpt-6.2-astra` pensa mais e custa 4 vezes isso). */
const DEFAULT_MODEL = "gpt-6.2-sol";
/** Quanto o modelo pensa antes de escrever. Mais esforço, resposta melhor, mais demora e mais custo. */
const REASONING_EFFORTS = ["low", "medium", "high", "xhigh"] as const;
type ReasoningEffort = (typeof REASONING_EFFORTS)[number];
const DEFAULT_EFFORT: ReasoningEffort = "medium";
/** O raciocínio conta neste teto também: a OpenAI recomenda reservar pelo menos 25 mil. */
const MAX_OUTPUT_TOKENS = 32_000;
/** Na dúvida, poucas: cada análise gasta créditos de verdade. */
const DEFAULT_DAILY_ANALYSES = 5;

export function isAnalysisConfigured(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

/** O modelo da análise. A leitura da nota usa um mais barato (`receipt.ts`). */
export function getOpenAIModel(): string {
  return process.env.OPENAI_MODEL || DEFAULT_MODEL;
}

function getEffort(): ReasoningEffort {
  const value = process.env.OPENAI_REASONING_EFFORT;
  return REASONING_EFFORTS.find((effort) => effort === value) ?? DEFAULT_EFFORT;
}

/** `OPENAI_DAILY_ANALYSES` é quantos pedidos à IA cabem por dia: análises e leituras de nota, somados. */
export function getDailyAnalyses(): number {
  const limit = Number(process.env.OPENAI_DAILY_ANALYSES);
  return Number.isInteger(limit) && limit >= 0 ? limit : DEFAULT_DAILY_ANALYSES;
}

type ServerClient = Awaited<ReturnType<typeof createClient>>;

/**
 * Reserva uma análise do dia (`supabase/add-ai-budget.sql`). Devolve quantas saíram hoje, contando esta, ou `null`
 * quando as de hoje acabaram; lança erro se não der para contar, e aí nada é pedido à OpenAI.
 */
export async function consumeAnalysis(supabase: ServerClient): Promise<number | null> {
  const { data, error } = await supabase.rpc("consume_ai_request", { daily_limit: getDailyAnalyses() });
  if (error) throw error;
  return typeof data === "number" ? data : null;
}

/**
 * Pede a análise e devolve o texto aos pedaços. Se o navegador desistir (`signal`), a geração para também: o que não
 * for lido não é pago.
 */
export function streamAnalysis(prompt: string, signal: AbortSignal): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  const abort = new AbortController();
  signal.addEventListener("abort", () => abort.abort(), { once: true });

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: AnalysisStreamEvent) => controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      try {
        const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
        const events = await client.responses.create(
          {
            model: getOpenAIModel(),
            instructions: IN_APP_INSTRUCTIONS,
            input: prompt,
            reasoning: { effort: getEffort() },
            max_output_tokens: MAX_OUTPUT_TOKENS,
            // A carteira não fica guardada na OpenAI para conversas seguintes.
            store: false,
            stream: true,
          },
          { signal: abort.signal }
        );
        for await (const event of events) {
          if (event.type === "response.output_text.delta") send({ type: "delta", text: event.delta });
          else if (event.type === "response.completed") send({ type: "done", status: "completed" });
          else if (event.type === "response.incomplete") send({ type: "done", status: "incomplete" });
          else if (event.type === "response.failed" || event.type === "error") {
            const code = event.type === "error" ? event.code : event.response.error?.code;
            console.error("[api:analysis] a OpenAI recusou", code ?? "sem código");
            send({ type: "error" });
          }
        }
      } catch (error: unknown) {
        if (!abort.signal.aborted) {
          console.error("[api:analysis]", error instanceof OpenAI.APIError ? `${error.status} ${error.code ?? ""}` : error);
          send({ type: "error" });
        }
      } finally {
        try {
          controller.close();
        } catch {
          // Já fechado: o navegador foi embora antes.
        }
      }
    },
    cancel() {
      abort.abort();
    },
  });
}
