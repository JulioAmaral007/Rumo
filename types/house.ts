/**
 * A casa dividida entre duas pessoas: contas do mês, entradas que abatem, o cartão da casa (fecha no último dia do mês) e as
 * caixinhas. Tudo mora na conta própria da casa.
 */
import type { MonthKey } from "./month";
import type { MonthlySchedule } from "./income";

export type PurchaseCategory = "market" | "meat" | "fuel" | "installment" | "other";
/** As categorias com meta em `goals`. A de parcelas fica em `weeklyLimit`, e "Outros" não tem. */
export type GoalCategory = Exclude<PurchaseCategory, "installment" | "other">;

export interface HouseSettings {
  people: [string, string];
  goals: Record<GoalCategory, number>;
  /**
   * A meta do mês de parcelas. O nome é o do antigo limite semanal da comida, que perdeu o uso: o campo foi reaproveitado
   * para não pedir SQL novo. Leia por `getCategoryGoal`.
   */
  weeklyLimit: number;
  /** Quem já pagou a parte de cada mês (0 e 1 são as posições em `people`). */
  paid: Record<MonthKey, number[]>;
}

/** O que se ajusta em Configurações: tudo menos quem já pagou. */
export type HouseRules = Omit<HouseSettings, "paid">;

export type BillFlow = "expense" | "income";

export interface HouseBill extends MonthlySchedule {
  id: string;
  flow: BillFlow;
  name: string;
  /** Item de outra conta: o valor dela passa a ser a soma dos itens. */
  parentId: string | null;
  /** Muda todo mês: só vale o que foi informado no próprio mês (luz, água, extra). */
  isVariable: boolean;
  startMonth: MonthKey;
  /** Último mês em que conta, quando foi removida. */
  endMonth: MonthKey | null;
  createdAt: string;
}

export interface HousePurchase {
  id: string;
  date: string;
  category: PurchaseCategory;
  /** O valor de cada fatura (numa compra parcelada, o de uma parcela). */
  amount: number;
  note: string;
  /** Em quantas faturas entra, a começar pela da data. */
  installments: number;
  /** Faturas em que já foi conferida. */
  checkedMonths: MonthKey[];
  createdAt: string;
}

/** Um produto da nota fiscal, como o mercado imprimiu. */
export interface ReceiptItem {
  /** O código interno do mercado: só vale dentro dele, por isso o produto se identifica por CNPJ + código. */
  code: string;
  name: string;
  quantity: number;
  /** UN, KG, PCT... */
  unit: string;
  unitPrice: number;
  /** O que o item custou na nota (já multiplicado pela quantidade). */
  total: number;
}

/** Uma nota fiscal lida (da foto, pela IA): os itens de uma compra. Apagar a compra apaga a nota. */
export interface HouseReceipt {
  id: string;
  /** A compra do cartão a que a nota pertence. */
  purchaseId: string;
  /**
   * Os 44 dígitos que identificam a nota: com eles, a mesma nota não entra duas vezes. `null` quando a chave não deu
   * para ler na foto (nota rasgada ou apagada).
   */
  accessKey: string | null;
  storeName: string;
  storeCnpj: string;
  date: string;
  /** O valor a pagar da nota (já com descontos). */
  total: number;
  items: ReceiptItem[];
  createdAt: string;
}

export interface BoxEntry {
  id: string;
  month: MonthKey;
  date: string;
  /** Negativo é retirada. */
  amount: number;
}

export interface HouseBox {
  id: string;
  name: string;
  /** O que já havia ao criar: não conta como guardado em mês nenhum. */
  openingBalance: number;
  target: number | null;
  /** A conta que a caixinha cobre numa emergência ("12 meses de Unimed"). */
  coversBillId: string | null;
  entries: BoxEntry[];
  createdAt: string;
}

/** O que se edita numa caixinha; os depósitos entram um a um. */
export type HouseBoxDetails = Pick<HouseBox, "name" | "openingBalance" | "target" | "coversBillId">;

export interface House {
  settings: HouseSettings;
  bills: HouseBill[];
  purchases: HousePurchase[];
  /** As notas fiscais lidas, ligadas às compras de mercado. */
  receipts: HouseReceipt[];
  boxes: HouseBox[];
}

/** A casa de outra conta, ligada a esta: dela sai a parte da pessoa nos gastos do painel, e a página Casa a abre. */
export interface LinkedHouse {
  house: House;
  /** A conta dona da casa. `null` enquanto o banco só deixa ler (falta rodar o `add-house-link.sql` novo). */
  houseId: string | null;
  /** A posição desta pessoa em `people`. */
  person: 0 | 1;
  /** O primeiro mês em que a parte da casa conta nos gastos dela. */
  startMonth: MonthKey;
}
