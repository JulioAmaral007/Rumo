import { z } from "zod";

import { isDateValue } from "@/lib/month";

import { monthKeySchema } from "./expense.schema";

export const MAX_HOUSE_INSTALLMENTS = 48;

const dateSchema = z.string().refine(isDateValue, "Data inválida");
const money = z.number().positive("Informe um valor maior que zero");
const monthAmounts = z.record(monthKeySchema, z.number().nonnegative());
const personName = z.string().trim().min(1, "Informe o nome").max(30, "Use até 30 caracteres");

export const PURCHASE_CATEGORIES = ["market", "meat", "fuel", "installment", "other"] as const;

export const houseSettingsSchema = z.object({
  people: z.tuple([personName, personName]),
  goals: z.object({ market: money, meat: money, fuel: money }),
  /** A meta de parcelas (ver `HouseSettings`). */
  weeklyLimit: money,
  paid: z.record(monthKeySchema, z.array(z.number().int().min(0).max(1))),
});

export const DEFAULT_HOUSE_SETTINGS: z.infer<typeof houseSettingsSchema> = {
  people: ["Thais", "Julio"],
  goals: { market: 700, meat: 600, fuel: 700 },
  weeklyLimit: 180,
  paid: {},
};

const billName = z.string().trim().min(1, "Dê um nome à conta").max(60, "Use até 60 caracteres");

const houseBillSchema = z.object({
  id: z.string().min(1),
  flow: z.enum(["expense", "income"]),
  name: billName,
  parentId: z.string().nullable(),
  isVariable: z.boolean(),
  startMonth: monthKeySchema,
  endMonth: monthKeySchema.nullable(),
  amounts: monthAmounts,
  overrides: monthAmounts,
  createdAt: z.string(),
});

const houseNote = z.string().trim().max(60, "Use até 60 caracteres");
const installmentCount = z
  .number()
  .int()
  .min(1, "Pelo menos 1 fatura")
  .max(MAX_HOUSE_INSTALLMENTS, `Até ${MAX_HOUSE_INSTALLMENTS} faturas`);

const housePurchaseSchema = z.object({
  id: z.string().min(1),
  date: dateSchema,
  category: z.enum(PURCHASE_CATEGORIES),
  amount: money,
  note: houseNote,
  installments: installmentCount,
  checkedMonths: z.array(monthKeySchema),
  createdAt: z.string(),
});

export const ACCESS_KEY_PATTERN = /^\d{44}$/;

const receiptItemSchema = z.object({
  /** O `cProd` da NF-e vai até 60 caracteres. */
  code: z.string().trim().max(60),
  name: z.string().trim().min(1).max(120),
  quantity: z.number().positive(),
  unit: z.string().trim().max(10),
  unitPrice: z.number().nonnegative(),
  total: z.number().nonnegative(),
});

/** A nota como o app a guarda, depois de conferida na tela. */
const receiptBodySchema = z.object({
  /** Sem a chave (ilegível na foto), a nota entra igual, só sem a trava contra nota repetida. */
  accessKey: z.string().regex(ACCESS_KEY_PATTERN, "Chave de acesso inválida").nullable(),
  storeName: z.string().trim().min(1).max(80),
  storeCnpj: z.string().trim().max(18),
  date: dateSchema,
  total: money,
  items: z.array(receiptItemSchema).min(1).max(500),
});

const houseReceiptSchema = receiptBodySchema.extend({
  id: z.string().min(1),
  purchaseId: z.string().min(1),
  createdAt: z.string(),
});

const boxName = z.string().trim().min(1, "Dê um nome à caixinha").max(40, "Use até 40 caracteres");

const houseBoxSchema = z.object({
  id: z.string().min(1),
  name: boxName,
  openingBalance: z.number().nonnegative(),
  target: money.nullable(),
  coversBillId: z.string().nullable(),
  entries: z.array(
    z.object({ id: z.string().min(1), month: monthKeySchema, date: dateSchema, amount: z.number() })
  ),
  createdAt: z.string(),
});

export const houseSchema = z.object({
  settings: houseSettingsSchema,
  bills: z.array(houseBillSchema),
  purchases: z.array(housePurchaseSchema),
  /** Backups da casa anteriores às notas não têm o campo. */
  receipts: z.array(houseReceiptSchema).default([]),
  boxes: z.array(houseBoxSchema),
});

export const linkedHouseSchema = z.object({
  house: houseSchema,
  houseId: z.uuid().nullable(),
  person: z.union([z.literal(0), z.literal(1)]),
  startMonth: monthKeySchema,
});

export const EMPTY_HOUSE: z.infer<typeof houseSchema> = {
  settings: DEFAULT_HOUSE_SETTINGS,
  bills: [],
  purchases: [],
  receipts: [],
  boxes: [],
};

// ---- O que as ações recebem ----

export const newPurchaseSchema = z.object({
  date: dateSchema,
  category: z.enum(PURCHASE_CATEGORIES),
  amount: money,
  note: houseNote,
  installments: installmentCount,
});

/** Compra nova: além dos dados, de quem é o cartão (a posição em `people`); `null` deixa o check vazio. */
export const addPurchaseSchema = newPurchaseSchema.extend({
  card: z.union([z.literal(0), z.literal(1)]).nullable(),
});

export const parsedReceiptSchema = receiptBodySchema;

/** O que a tela manda ao guardar uma nota lida: a nota, a categoria da compra e, se houver, a compra já lançada. */
export const newReceiptSchema = z.object({
  receipt: receiptBodySchema,
  category: z.enum(["market", "meat"]),
  /** A compra lançada à mão que a pessoa disse ser a da nota (`findLinkCandidates`): a nota se liga a ela em vez de criar outra. */
  purchaseId: z.string().min(1).nullable(),
  /** De quem é o cartão da compra nova (a posição em `people`); `null` deixa o check vazio. */
  card: z.union([z.literal(0), z.literal(1)]).nullable(),
});

export const billInputSchema = z.object({
  /** Ausente ao criar. */
  id: z.string().min(1).optional(),
  flow: z.enum(["expense", "income"]),
  name: billName,
  parentId: z.string().nullable(),
  isVariable: z.boolean(),
  /** O mês na tela, onde o valor passa a valer. */
  month: monthKeySchema,
  amount: z.number().nonnegative(),
  scope: z.enum(["forward", "month"]),
});

export const boxInputSchema = z.object({
  id: z.string().min(1).optional(),
  name: boxName,
  openingBalance: z.number().nonnegative(),
  target: money.nullable(),
  coversBillId: z.string().nullable(),
});

export const boxEntrySchema = z.object({
  boxId: z.string().min(1),
  month: monthKeySchema,
  date: dateSchema,
  amount: z.number().refine((value) => value !== 0, "Informe um valor maior que zero"),
});

export const houseRulesSchema = houseSettingsSchema.omit({ paid: true });

export type ParsedReceipt = z.infer<typeof parsedReceiptSchema>;
export type NewReceiptInput = z.infer<typeof newReceiptSchema>;
export type NewPurchaseInput = z.infer<typeof newPurchaseSchema>;
export type AddPurchaseInput = z.infer<typeof addPurchaseSchema>;
export type BillInput = z.infer<typeof billInputSchema>;
export type BoxInput = z.infer<typeof boxInputSchema>;
export type BoxEntryInput = z.infer<typeof boxEntrySchema>;
export type HouseRulesInput = z.infer<typeof houseRulesSchema>;
