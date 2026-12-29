/** Os proventos como a B3 os informa: o que é do ticker, o que é renda e o que guardar quando o ano vira. */
import { isDateValue } from "@/lib/month";
import type { RawCashDividend } from "@/schemas/b3.schema";
import type { DividendClass, DividendEvent } from "@/types/market";

/** O que o código ISIN diz do papel, pelo fim do ticker: PETR3 é ON, PETR4 é PN, TAEE11 é unit. */
const SHARE_TYPES: Record<string, string> = {
  "3": "ACNOR",
  "4": "ACNPR",
  "5": "ACNPA",
  "6": "ACNPB",
  "7": "ACNPC",
  "8": "ACNPD",
  "11": "(?:CDAM|UNT)",
};

/** A resposta traz todos os papéis da empresa ou do fundo, inclusive recibos de subscrição, que pagam outro valor. */
function getIsinPattern(symbol: string, assetClass: DividendClass): RegExp | null {
  const type = assetClass === "stock" ? SHARE_TYPES[symbol.slice(4)] : "CTF";
  return type ? new RegExp(`^BR[A-Z0-9]{4}${type}`) : null;
}

const LABELS: Record<string, string> = { "JRS CAP PROPRIO": "JCP" };

/** Amortização e restituição devolvem o capital investido: não são renda. */
const CAPITAL_RETURN = /^(AMORTIZ|REST)/;

/** "21/12/2026" → "2026-12-21"; `null` sem data ou com a data postiça "31/12/9999". */
function toDate(value: string | null | undefined): string | null {
  const date = (value ?? "").split("/").reverse().join("-");
  return isDateValue(date) && !date.startsWith("9999") ? date : null;
}

export function toDividendEvents(symbol: string, assetClass: DividendClass, dividends: RawCashDividend[]): DividendEvent[] {
  const isin = getIsinPattern(symbol, assetClass);
  if (!isin) return [];
  return dividends.flatMap(({ isinCode, label, rate, lastDatePrior, paymentDate }): DividendEvent[] => {
    const name = label?.trim().toUpperCase() || "PROVENTO";
    const value = Number((rate ?? "").replaceAll(".", "").replace(",", "."));
    if (!isin.test(isinCode ?? "") || CAPITAL_RETURN.test(name) || !(value > 0)) return [];
    return [
      {
        symbol,
        label: LABELS[name] ?? name,
        rate: value,
        recordDate: toDate(lastDatePrior),
        paymentDate: toDate(paymentDate),
      },
    ];
  });
}

const identify = ({ label, rate, recordDate, paymentDate }: DividendEvent) =>
  [label, rate, recordDate, paymentDate].join("|");

/**
 * A B3 só lista o que é pago do começo do ano em diante. Do ano corrente vale o que ela diz agora (uma data adiada
 * não pode contar duas vezes); dos anteriores, continua o que já se tinha guardado.
 */
export function mergeDividends(fresh: DividendEvent[], stored: DividendEvent[], today: string): DividendEvent[] {
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const known = new Set(fresh.map(identify));
  const past = stored.filter(
    (event) => event.paymentDate !== null && event.paymentDate < yearStart && !known.has(identify(event))
  );
  return [...fresh, ...past];
}
