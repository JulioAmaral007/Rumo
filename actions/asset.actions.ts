import {
  assetInputSchema,
  manualDividendInputSchema,
  manualPriceInputSchema,
  operationInputSchema,
  type AssetInput,
  type ManualDividendInput,
  type OperationInput,
} from "@/schemas/asset.schema";
import * as assetService from "@/services/asset.service";
import type { Asset } from "@/types/asset";

export interface AssetActionState {
  error?: string;
}

export interface DeleteAssetActionState extends AssetActionState {
  /** O registro apagado, para o "Desfazer". */
  removed?: Asset;
}

const SAVE_ERROR = "Não foi possível salvar. Confira a internet e tente de novo.";

function describe(error: unknown): string {
  return error instanceof assetService.AssetRuleError ? error.message : SAVE_ERROR;
}

async function save(write: () => Promise<void>): Promise<AssetActionState> {
  try {
    await write();
    return {};
  } catch (error) {
    return { error: describe(error) };
  }
}

const invalid = (message: string | undefined): AssetActionState => ({ error: message ?? "Dados inválidos" });

export async function addAssetAction(input: AssetInput): Promise<AssetActionState> {
  const parsed = assetInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);

  return save(() => assetService.addAsset(parsed.data));
}

export async function addOperationAction(assetId: string, input: OperationInput): Promise<AssetActionState> {
  const parsed = operationInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);

  return save(() => assetService.addOperation(assetId, parsed.data));
}

export async function removeOperationAction(assetId: string, operationId: string): Promise<AssetActionState> {
  return save(() => assetService.removeOperation(assetId, operationId));
}

export async function setManualPriceAction(
  assetId: string,
  price: number | null,
  date: string
): Promise<AssetActionState> {
  const parsed = manualPriceInputSchema.safeParse({ price, date });
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);

  return save(() => assetService.setManualPrice(assetId, parsed.data.price, parsed.data.date));
}

export async function setManualDividendAction(input: ManualDividendInput): Promise<AssetActionState> {
  const parsed = manualDividendInputSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message);

  return save(() => assetService.setManualDividend(parsed.data));
}

export async function deleteAssetAction(id: string): Promise<DeleteAssetActionState> {
  try {
    return { removed: await assetService.deleteAsset(id) };
  } catch (error) {
    return { error: describe(error) };
  }
}

export async function restoreAssetAction(asset: Asset): Promise<AssetActionState> {
  return save(() => assetService.restoreAsset(asset));
}
