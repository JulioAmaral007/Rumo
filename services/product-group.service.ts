/**
 * O tipo de cada produto da nota (carne, laticínio, limpeza...), deduzido do nome que o mercado imprimiu.
 * É uma estimativa por palavras: a nota não traz categoria e o nome vem abreviado ("DETERG LIQ", "QJO MUSS").
 * Nada disso é guardado; o que não bate com nenhuma regra cai em "Outros".
 */

export const PRODUCT_GROUPS = ["meat", "dairy", "produce", "pantry", "drinks", "cleaning", "other"] as const;
export type ProductGroup = (typeof PRODUCT_GROUPS)[number];

export const PRODUCT_GROUP_LABELS: Record<ProductGroup, string> = {
  meat: "Carnes e ovos",
  dairy: "Laticínios",
  produce: "Hortifrúti",
  pantry: "Mercearia e padaria",
  drinks: "Bebidas",
  cleaning: "Limpeza e higiene",
  other: "Outros",
};

/**
 * A ordem importa: vale a primeira regra que bater. Limpeza vem antes porque "água sanitária" não é bebida e
 * "creme dental" não é laticínio; os termos são começos de palavra (expressões regulares, sem acento).
 */
const RULES: { group: Exclude<ProductGroup, "other">; terms: string[] }[] = [
  {
    group: "cleaning",
    terms: [
      "deterg", "sabao", "sabonete", "amaciante", "desinf", "sanitaria", "agua sanit", "esponja", "multiuso", "limpador",
      "cloro", "alvejante", "lustra", "inseticida", "papel hig", "p\\.? ?hig", "papel toalha", "guardanapo",
      "saco (de )?lixo", "shampoo", "xampu", "condicionador", "creme dental", "pasta dental", "escova", "fio dental",
      "desodorante", "absorvente", "fralda", "cotonete", "alcool", "lava ?roupa", "lava ?loica", "veja\\b", "omo\\b",
    ],
  },
  {
    group: "dairy",
    terms: [
      "leite", "queijo", "qjo", "muss", "mucarela", "requeijao", "iogurte", "iog\\b", "manteiga", "margarina", "creme de leite",
      "nata\\b", "coalho", "parmesao", "ricota", "cottage", "cream cheese", "danone", "chantilly",
    ],
  },
  {
    group: "meat",
    terms: [
      "carne", "file", "frango", "peito de", "coxa", "sobrecoxa", "asa\\b", "bovin", "suin", "picanha", "alcatra", "acem",
      "patinho", "coxao", "costela", "maminha", "fraldinha", "contra ?file", "linguica", "salsicha", "bacon", "presunto",
      "mortadela", "salame", "peixe", "tilapia", "salmao", "sardinha", "atum", "camarao", "hamburguer", "bife", "moida",
      "ovos?\\b",
    ],
  },
  {
    group: "drinks",
    terms: [
      "refrigerante", "refri\\b", "coca", "guarana", "fanta", "sprite", "suco", "nectar", "cerveja", "vinho", "vodka",
      "whisky", "agua", "energetico", "isotonico", "cha\\b", "refresco",
    ],
  },
  {
    // Batata congelada e palha não são hortifrúti: precisa vir antes de "batata".
    group: "pantry",
    terms: ["mccain", "batata mc", "batata palha"],
  },
  {
    group: "produce",
    terms: [
      "banana", "maca\\b", "laranja", "limao", "tomate", "cebola", "alho", "batata", "cenoura", "alface", "mamao", "melancia",
      "melao", "abacaxi", "uva", "manga\\b", "abobora", "abobrinha", "pepino", "pimentao", "brocolis", "couve", "repolho",
      "beterraba", "mandioca", "aipim", "chuchu", "morango", "abacate", "pera\\b", "tempero verde", "cheiro verde", "coentro",
      "salsa\\b", "hortela", "rucula", "vagem",
    ],
  },
  {
    group: "pantry",
    terms: [
      "arroz", "feijao", "macarrao", "massa", "espaguete", "farinha", "acucar", "sal\\b", "oleo", "azeite", "cafe", "biscoito",
      "bolacha", "molho", "extrato", "pao\\b", "paes\\b", "bolo", "cereal", "aveia", "granola", "milho", "ervilha", "fuba",
      "tapioca", "maionese", "ketchup", "catchup", "mostarda", "vinagre", "chocolate", "achocolatado", "gelatina", "doce",
      "torrada", "salgadinho", "snack", "geleia", "mel\\b", "amendoim", "castanha", "lentilha", "grao",
    ],
  },
];

const COMPILED_RULES = RULES.map(({ group, terms }) => ({
  group,
  // O termo vale no começo de uma palavra: "sal" não casa com "salada" por causa do `\b` dos que precisam.
  pattern: new RegExp(`(?:^|[^a-z0-9])(?:${terms.join("|")})`),
}));

/** Minúsculas, sem acento e com espaços simples: o nome do produto pronto para comparar. */
export function normalizeProductName(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export function classifyProduct(name: string): ProductGroup {
  const normalized = normalizeProductName(name);
  return COMPILED_RULES.find((rule) => rule.pattern.test(normalized))?.group ?? "other";
}
