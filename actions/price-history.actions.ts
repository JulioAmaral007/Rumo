import { recordPricesSchema, type RecordPricesInput } from "@/schemas/price-history.schema";
import * as priceHistoryService from "@/services/price-history.service";

interface PriceHistoryActionState {
  error?: string;
}

const SAVE_ERROR = "Não foi possível guardar os preços de hoje.";

export async function recordPricesAction(input: RecordPricesInput): Promise<PriceHistoryActionState> {
  const parsed = recordPricesSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  try {
    await priceHistoryService.recordPrices(parsed.data);
    return {};
  } catch (error) {
    console.error("[action:record-prices]", error);
    return { error: SAVE_ERROR };
  }
}
