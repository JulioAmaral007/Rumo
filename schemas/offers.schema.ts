import { z } from "zod";

import { isDateValue } from "@/lib/month";
import { PRODUCT_GROUPS } from "@/services/product-group.service";

const dateSchema = z.string().refine(isDateValue, "Data inválida");

export const offerSchema = z.object({
  /** O produto como está no encarte, com marca e tamanho. */
  name: z.string().min(1),
  /** Quanto vem na embalagem, na unidade de `unit` (500 g é 0,5 kg). */
  size: z.number().positive(),
  unit: z.enum(["kg", "l", "un"]),
  price: z.number().positive(),
  /** O preço de quem tem o cartão do mercado. */
  clubPrice: z.number().positive().optional(),
  group: z.enum(PRODUCT_GROUPS),
  /** Último dia em que o preço vale. */
  until: dateSchema,
  /** O mesmo texto em dois mercados diz que os produtos se comparam. */
  match: z.string().min(1).optional(),
});

export const offersFileSchema = z.object({
  researchedAt: dateSchema,
  stores: z.array(
    z.object({
      id: z.string().min(1),
      name: z.string().min(1),
      place: z.string().min(1),
      url: z.url(),
      clubName: z.string().min(1).optional(),
      offers: z.array(offerSchema),
    })
  ),
});
