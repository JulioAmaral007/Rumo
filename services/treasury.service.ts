/**
 * O preço dos títulos do Tesouro Direto: lê a lista do site (ou o arquivo do Tesouro Transparente, a reserva) e acha
 * nela o título que a pessoa cadastrou. O nome na carteira é livre ("Tesouro IPCA+ 2035", "selic 2029"), então a busca é pelo tipo e pelo ano.
 */
import { isDateValue } from "@/lib/month";
import type { TreasuryRow } from "@/schemas/prices.schema";

export interface TreasuryBond {
  /** O nome oficial, sem o ano: "Tesouro IPCA+ com Juros Semestrais". */
  name: string;
  /** "YYYY-MM-DD". */
  maturity: string;
  /** O dia do preço, "YYYY-MM-DD". */
  date: string;
  /** Quanto o Tesouro paga por um título vendido hoje: é o que a posição vale, e não o preço de compra. */
  price: number;
}

/** Os títulos da lista do site. O ano sai do nome: quem identifica o título é o tipo e o vencimento. */
export function toBonds(rows: TreasuryRow[]): TreasuryBond[] {
  return rows.flatMap(({ treasuryBondName, maturityDate, lastMarketPricingDate, unitaryRedemptionValue }): TreasuryBond[] => {
    const name = (treasuryBondName ?? "").replace(/\s*20\d{2}$/, "").trim();
    const maturity = (maturityDate ?? "").slice(0, 10);
    const date = (lastMarketPricingDate ?? "").slice(0, 10);
    const price = unitaryRedemptionValue ?? 0;
    if (!name || !isDateValue(maturity) || !isDateValue(date) || !(price > 0)) return [];
    return [{ name, maturity, date, price }];
  });
}

const COLUMNS = { name: "Tipo Titulo", maturity: "Data Vencimento", date: "Data Base", price: "PU Venda Manha" } as const;

const toIsoDate = (value: string | undefined) => (value ?? "").trim().split("/").reverse().join("-");

/**
 * Os títulos do dia mais novo de um pedaço do arquivo (cabeçalho e as primeiras linhas). O pedaço é cortado no meio de
 * uma linha, então a última é descartada. Lança se o cabeçalho não for o esperado.
 */
export function parseLatestBonds(csv: string): TreasuryBond[] {
  const lines = csv.split(/\r?\n/).slice(0, -1);
  const header = (lines[0] ?? "").split(";").map((column) => column.trim());
  const index = {
    name: header.indexOf(COLUMNS.name),
    maturity: header.indexOf(COLUMNS.maturity),
    date: header.indexOf(COLUMNS.date),
    price: header.indexOf(COLUMNS.price),
  };
  if (Object.values(index).includes(-1)) throw new Error("Tesouro: o arquivo mudou de formato");

  const bonds = lines.slice(1).flatMap((line): TreasuryBond[] => {
    const cells = line.split(";");
    const maturity = toIsoDate(cells[index.maturity]);
    const date = toIsoDate(cells[index.date]);
    const price = Number((cells[index.price] ?? "").replaceAll(".", "").replace(",", "."));
    // Preço zerado é um título sem recompra no dia, não um título que não vale nada.
    if (!isDateValue(maturity) || !isDateValue(date) || !(price > 0)) return [];
    return [{ name: (cells[index.name] ?? "").trim(), maturity, date, price }];
  });
  const latest = bonds.reduce((newest, bond) => (bond.date > newest ? bond.date : newest), "");
  return bonds.filter((bond) => bond.date === latest);
}

interface BondKind {
  pattern: RegExp;
  name: string;
  /** O nome da versão que paga juros a cada seis meses, quando há as duas. */
  couponName?: string;
  /** O ano do nome é o do começo da renda; o título vence tantos anos depois. */
  yearsToMaturity?: number;
}

const BOND_KINDS: BondKind[] = [
  // 240 parcelas mensais, de janeiro do ano do nome a dezembro de 19 anos depois.
  { pattern: /renda/, name: "Tesouro Renda+ Aposentadoria Extra", yearsToMaturity: 19 },
  // 60 parcelas mensais: termina em dezembro de 4 anos depois.
  { pattern: /educa/, name: "Tesouro Educa+", yearsToMaturity: 4 },
  { pattern: /igp-?m/, name: "Tesouro IGPM+ com Juros Semestrais" },
  { pattern: /selic/, name: "Tesouro Selic" },
  { pattern: /tesouro reserva/, name: "Tesouro Reserva" },
  { pattern: /ipca/, name: "Tesouro IPCA+", couponName: "Tesouro IPCA+ com Juros Semestrais" },
  { pattern: /pre-?fixado/, name: "Tesouro Prefixado", couponName: "Tesouro Prefixado com Juros Semestrais" },
];

const FULL_DATE = /(\d{2})\/(\d{2})\/(20\d{2})/;
const YEARS = /(?<!\d)20\d{2}(?!\d)/g;

/** O título que o nome descreve; `null` se o nome não diz qual é (sem ano, dois anos) ou se ele não está na lista. */
export function findBond(typedName: string, bonds: TreasuryBond[]): TreasuryBond | null {
  const text = typedName.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  const kind = BOND_KINDS.find(({ pattern }) => pattern.test(text));
  if (!kind) return null;

  const paysCoupon = /semestra|com juros/.test(text) && !/sem juros/.test(text);
  const name = paysCoupon ? (kind.couponName ?? kind.name) : kind.name;
  const [, day, month, year] = FULL_DATE.exec(text) ?? [];
  const years = new Set(text.match(YEARS));
  const [onlyYear] = years;
  const maturity =
    day && month && year
      ? `${year}-${month}-${day}`
      : onlyYear && years.size === 1
        ? String(Number(onlyYear) + (kind.yearsToMaturity ?? 0))
        : null;
  if (maturity === null) return null;

  const matches = bonds.filter((bond) => bond.name === name && bond.maturity.startsWith(maturity));
  // Dois títulos com o mesmo nome: melhor sem preço do que com o do outro.
  return matches.length === 1 ? (matches[0] ?? null) : null;
}
