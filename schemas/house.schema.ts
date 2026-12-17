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
  boxes: z.array(houseBoxSchema),
});

export const EMPTY_HOUSE: z.infer<typeof houseSchema> = {
  settings: DEFAULT_HOUSE_SETTINGS,
  bills: [],
  purchases: [],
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

export type NewPurchaseInput = z.infer<typeof newPurchaseSchema>;
export type BillInput = z.infer<typeof billInputSchema>;
export type BoxInput = z.infer<typeof boxInputSchema>;
export type BoxEntryInput = z.infer<typeof boxEntrySchema>;
export type HouseRulesInput = z.infer<typeof houseRulesSchema>;
