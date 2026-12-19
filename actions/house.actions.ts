import {
  addPurchaseSchema,
  billInputSchema,
  boxEntrySchema,
  boxInputSchema,
  houseRulesSchema,
  newPurchaseSchema,
  newReceiptSchema,
  type AddPurchaseInput,
  type BillInput,
  type BoxEntryInput,
  type BoxInput,
  type HouseRulesInput,
  type NewPurchaseInput,
  type NewReceiptInput,
} from "@/schemas/house.schema";
import * as houseService from "@/services/house.service";
import type { MonthKey } from "@/types/month";

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

interface ActionState {
  error?: string;
}

async function run(name: string, task: () => Promise<void>): Promise<ActionState> {
  try {
    await task();
    return {};
  } catch (error) {
    console.error(`[action:${name}]`, error);
    return { error: SAVE_ERROR };
  }
}

interface Schema<T> {
  safeParse: (input: unknown) => { success: true; data: T } | { success: false; error: { issues: { message: string }[] } };
}

async function parseAndRun<T>(
  name: string,
  schema: Schema<T>,
  input: unknown,
  task: (data: T) => Promise<void>
): Promise<ActionState> {
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  return run(name, () => task(parsed.data));
}

export const saveBillAction = (input: BillInput) =>
  parseAndRun("save-bill", billInputSchema, input, houseService.saveBill);

export const stopBillAction = (id: string, month: MonthKey) =>
  run("stop-bill", () => houseService.stopBill(id, month));

export const addPurchaseAction = (input: AddPurchaseInput) =>
  parseAndRun("add-purchase", addPurchaseSchema, input, houseService.addPurchase);

export const updatePurchaseAction = (id: string, input: NewPurchaseInput) =>
  parseAndRun("update-purchase", newPurchaseSchema, input, (data) => houseService.updatePurchase(id, data));

export const cyclePurchaseCheckAction = (id: string, month: MonthKey) =>
  run("check-purchase", () => houseService.cyclePurchaseCheck(id, month));

export const deletePurchaseAction = (id: string) => run("delete-purchase", () => houseService.deletePurchase(id));

export async function addReceiptAction(input: NewReceiptInput): Promise<ActionState> {
  const parsed = newReceiptSchema.safeParse(input);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dados inválidos" };
  try {
    await houseService.addReceipt(parsed.data);
    return {};
  } catch (error) {
    console.error("[action:add-receipt]", error);
    // A nota repetida tem mensagem própria: "Confira a internet" faria a pessoa tentar de novo à toa.
    return { error: error instanceof houseService.ReceiptRuleError ? error.message : SAVE_ERROR };
  }
}

export const deleteReceiptAction = (id: string) => run("delete-receipt", () => houseService.deleteReceipt(id));

export const saveBoxAction = (input: BoxInput) => parseAndRun("save-box", boxInputSchema, input, houseService.saveBox);

export const addBoxEntryAction = (input: BoxEntryInput) =>
  parseAndRun("box-entry", boxEntrySchema, input, houseService.addBoxEntry);

export const deleteBoxAction = (id: string) => run("delete-box", () => houseService.deleteBox(id));

export const togglePaidAction = (month: MonthKey, person: 0 | 1) =>
  run("toggle-paid", () => houseService.togglePaid(month, person));

export const saveHouseRulesAction = (input: HouseRulesInput) =>
  parseAndRun("house-rules", houseRulesSchema, input, houseService.saveRules);
