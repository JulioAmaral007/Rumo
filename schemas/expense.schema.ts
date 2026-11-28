import { z } from "zod";

import { isMonthKey } from "@/lib/month";
import { parseCurrencyInput } from "@/lib/utils";

export const MAX_INSTALLMENTS = 120;

export const monthKeySchema = z.string().refine(isMonthKey, "Mês inválido");

const storedBaseShape = {
  id: z.string().min(1),
  name: z.string().min(1),
  startMonth: monthKeySchema,
  endMonth: monthKeySchema.nullable(),
  paidMonths: z.array(monthKeySchema),
  createdAt: z.string(),
  updatedAt: z.string(),
  deletedAt: z.string().nullable(),
};

/** Formato guardado no localStorage (e dentro do arquivo de backup). */
export const storedExpenseSchema = z.discriminatedUnion("kind", [
  z.object({
    ...storedBaseShape,
    kind: z.literal("fixed"),
    amounts: z.record(monthKeySchema, z.number().positive()),
    overrides: z.record(monthKeySchema, z.number().positive()),
  }),
  z.object({
    ...storedBaseShape,
    kind: z.literal("installment"),
    amount: z.number().positive(),
    installments: z.number().int().min(1).max(MAX_INSTALLMENTS),
  }),
  z.object({ ...storedBaseShape, kind: z.literal("single"), amount: z.number().positive() }),
]);

export const storedExpensesSchema = z.array(storedExpenseSchema);

const nameSchema = z.string().trim().min(1, "Dê um nome ao gasto").max(60, "Use até 60 caracteres");
const amountSchema = z.number().positive("Informe um valor maior que zero");

const installmentFields = {
  installments: z.number().int().min(2, "Use pelo menos 2 parcelas").max(MAX_INSTALLMENTS),
  /** Qual parcela cai no mês `month` — permite cadastrar uma compra já em andamento. */
  currentNumber: z.number().int().min(1),
};

/** Dados para criar um gasto, a partir do mês que está na tela. */
export const newExpenseSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("fixed"), month: monthKeySchema, name: nameSchema, amount: amountSchema }),
  z.object({
    kind: z.literal("installment"),
    month: monthKeySchema,
    name: nameSchema,
    amount: amountSchema,
    ...installmentFields,
  }),
  z.object({ kind: z.literal("single"), month: monthKeySchema, name: nameSchema, amount: amountSchema }),
]);

/** "forward" = deste mês em diante; "month" = só no mês que está na tela. */
export const editScopes = ["forward", "month"] as const;

export const expenseEditSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("fixed"),
    month: monthKeySchema,
    name: nameSchema,
    amount: amountSchema,
    scope: z.enum(editScopes),
  }),
  z.object({
    kind: z.literal("installment"),
    month: monthKeySchema,
    name: nameSchema,
    amount: amountSchema,
    ...installmentFields,
  }),
  z.object({ kind: z.literal("single"), month: monthKeySchema, name: nameSchema, amount: amountSchema }),
]);

export type NewExpenseInput = z.infer<typeof newExpenseSchema>;
export type ExpenseEditInput = z.infer<typeof expenseEditSchema>;

/** Formulário: o valor vem mascarado (centavos em texto) e os números vêm como texto. */
export const expenseFormSchema = z
  .object({
    kind: z.enum(["fixed", "installment", "single"]),
    name: nameSchema,
    amount: z.string().refine((value) => parseCurrencyInput(value) > 0, "Informe um valor maior que zero"),
    installments: z.string(),
    currentNumber: z.string(),
    scope: z.enum(editScopes),
  })
  .superRefine((values, context) => {
    if (values.kind !== "installment") return;

    const total = Number(values.installments);
    if (!Number.isInteger(total) || total < 2 || total > MAX_INSTALLMENTS) {
      context.addIssue({
        code: "custom",
        path: ["installments"],
        message: `Informe de 2 a ${MAX_INSTALLMENTS} parcelas`,
      });
      return;
    }

    const current = Number(values.currentNumber);
    if (!Number.isInteger(current) || current < 1 || current > total) {
      context.addIssue({
        code: "custom",
        path: ["currentNumber"],
        message: `A parcela do mês precisa estar entre 1 e ${total}`,
      });
    }
  });

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
