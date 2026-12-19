import { z } from "zod";

/**
 * O que a IA devolve ao ler a foto da nota (`lib/openai/receipt.ts`). Vai à OpenAI como o formato da resposta, então
 * fica sem limites de tamanho e com todo campo presente (`null` quando não deu para ler): quem arruma os números e
 * corta os textos é `toReceiptDraft` (`receipt-photo.service.ts`), e a pessoa confere tudo antes de salvar.
 */
export const receiptReadingSchema = z.object({
  /** `false` quando a foto não é de uma nota fiscal ou cupom. */
  isReceipt: z.boolean(),
  storeName: z.string().nullable(),
  storeCnpj: z.string().nullable(),
  /** A chave de acesso impressa (44 dígitos), só os números. */
  accessKey: z.string().nullable(),
  /** `YYYY-MM-DD`. */
  date: z.string().nullable(),
  /** O valor a pagar, já com descontos. */
  total: z.number().nullable(),
  items: z.array(
    z.object({
      code: z.string().nullable(),
      name: z.string(),
      quantity: z.number().nullable(),
      unit: z.string().nullable(),
      unitPrice: z.number().nullable(),
      total: z.number().nullable(),
      /** A IA não teve certeza da linha (amassada, apagada, cortada): a tela marca para conferir. */
      unsure: z.boolean(),
    })
  ),
});

/** `POST /api/receipts`: a leitura e quantas leituras com IA do dia já saíram. */
export const receiptReadResponseSchema = z.object({
  reading: receiptReadingSchema,
  used: z.number().int().nonnegative(),
  limit: z.number().int().nonnegative(),
});

export const receiptReadErrorSchema = z.object({ error: z.string() });

export type ReceiptReading = z.infer<typeof receiptReadingSchema>;
