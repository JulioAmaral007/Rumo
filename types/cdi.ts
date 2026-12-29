/** O CDI de um dia útil, em % ao dia (0,050788), como o Banco Central publica. */
export interface CdiDay {
  /** "YYYY-MM-DD". */
  date: string;
  rate: number;
}

/** O que a rota `/api/cdi` devolve: os dias publicados, do mais antigo para o mais novo. */
export interface CdiHistory {
  days: CdiDay[];
}

/** A taxa oficial mais nova, em % ao ano, e o dia dela. */
export interface OfficialCdi {
  annualRate: number;
  date: string;
}
