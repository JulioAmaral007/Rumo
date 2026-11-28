import { investmentInputSchema, yieldSettingsSchema } from "@/schemas/investment.schema";
import type { InvestmentInput, YieldSettingsInput } from "@/schemas/investment.schema";
import * as investmentService from "@/services/investment.service";
import type { Investment } from "@/types/investment";

export interface InvestmentActionState {
  error?: string;
}

export interface DeleteInvestmentActionState extends InvestmentActionState {
  /** O registro apagado, para o "Desfazer". */
  removed?: Investment;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

async function save(write: () => Promise<void>): Promise<InvestmentActionState> {
  try {
    await write();
    return {};
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function createInvestmentAction(input: InvestmentInput): Promise<InvestmentActionState> {
  const parsed = investmentInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => investmentService.createInvestment(parsed.data));
}

export async function editInvestmentAction(id: string, input: InvestmentInput): Promise<InvestmentActionState> {
  const parsed = investmentInputSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => investmentService.editInvestment(id, parsed.data));
}

export async function deleteInvestmentAction(id: string): Promise<DeleteInvestmentActionState> {
  try {
    return { removed: await investmentService.deleteInvestment(id) };
  } catch {
    return { error: SAVE_ERROR };
  }
}

export async function restoreInvestmentAction(investment: Investment): Promise<InvestmentActionState> {
  return save(() => investmentService.restoreInvestment(investment));
}

export async function setYieldSettingsAction(input: YieldSettingsInput): Promise<InvestmentActionState> {
  const parsed = yieldSettingsSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };

  return save(() => investmentService.setYieldSettings(parsed.data));
}
