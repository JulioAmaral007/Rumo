import type { PriceCeilingAsset } from "@/services/price-ceiling.service";

/**
 * O que conferir, além do preço teto, antes de comprar. Conteúdo fixo, não dado: sai de uma pesquisa de 2026-12-15 em
 * material de corretoras, da B3 (Bora Investir) e de blogs de investimento (fontes em `CHECKLIST_SOURCES`). Os números
 * são **atalhos que essas fontes citam**, não regras: mudam com os juros e com o setor, e os próprios textos dizem que
 * nenhum indicador vale sozinho. Não é recomendação de compra.
 */
export interface ChecklistItem {
  name: string;
  /** O que olhar e como ler. */
  check: string;
}

/** Num FII, um fundo é de tijolo ou de papel: os grupos de cada um só contam para quem o escolhe. */
export type FiiKind = "brick" | "paper";

export interface ChecklistGroup {
  title: string;
  /** Só vale para esse tipo de FII; sem isso, vale para todos. */
  kind?: FiiKind;
  items: ChecklistItem[];
}

const STOCK_CHECKLIST: ChecklistGroup[] = [
  {
    title: "Está barata?",
    items: [
      {
        name: "P/L",
        check:
          "Preço ÷ lucro por ação. Costuma-se olhar abaixo de 15, mas compare com o setor e com a renda fixa: com o CDI alto, um P/L alto só se justifica com crescimento forte.",
      },
      {
        name: "P/VP",
        check:
          "Preço ÷ patrimônio por ação. Abaixo de 1 pode ser desconto ou problema estrutural. Diz mais em bancos, seguradoras e empresas de ativos tangíveis.",
      },
      {
        name: "EV/EBITDA",
        check: "Inclui a dívida na conta: serve para comparar empresas alavancadas e de commodities. Compare só dentro do setor.",
      },
    ],
  },
  {
    title: "Dá lucro de verdade?",
    items: [
      {
        name: "ROE",
        check:
          "Lucro ÷ patrimônio. Acima de 15% costuma ser citado como bom, e a Selic serve de régua. Desconfie se vem de dívida alta ou patrimônio pequeno, e não compare setores diferentes.",
      },
      {
        name: "Margem líquida",
        check: "Quanto de cada real vendido vira lucro. Veja se sobe ou cai ao longo dos anos e como está frente aos concorrentes.",
      },
      {
        name: "Lucro e caixa",
        check:
          "Vários anos de resultado, não só o último trimestre. Compare o lucro com o fluxo de caixa livre: dá para o lucro crescer e o caixa encolher.",
      },
    ],
  },
  {
    title: "Aguenta um ano ruim?",
    items: [
      {
        name: "Dívida líquida ÷ EBITDA",
        check:
          "Quantos anos de geração de caixa pagariam a dívida. Abaixo de 2x costuma ser saudável e acima de 4x é alavancagem alta, pior com juros altos. O método de Bazin evitava passar de 3x.",
      },
      {
        name: "Dívida líquida ÷ patrimônio",
        check: "O método de Bazin pedia abaixo de 100%. Veja também caixa, juros e os vencimentos da dívida.",
      },
    ],
  },
  {
    title: "Os dividendos duram?",
    items: [
      {
        name: "Payout e histórico",
        check:
          "Pelo menos 5 anos de pagamentos, sem cortes grandes. Confira se o lucro e o caixa sustentam o que é distribuído.",
      },
      {
        name: "Yield alto demais",
        check:
          "Pode vir de um pagamento extraordinário ou de uma queda forte da cotação. Tire o extraordinário antes de usar o número no Bazin.",
      },
    ],
  },
  {
    title: "O que os números não mostram",
    items: [
      {
        name: "Governança e setor",
        check:
          "Controlador, histórico com minoritários e se o setor é duradouro (energia e saneamento são exemplos de setores perenes). Empresas cíclicas distorcem todos os múltiplos.",
      },
    ],
  },
];

const FII_CHECKLIST: ChecklistGroup[] = [
  {
    title: "Todo FII",
    items: [
      {
        name: "P/VP",
        check:
          "Preço da cota ÷ valor patrimonial. Abaixo de 1 sugere desconto, mas descubra por que ele existe: um P/VP baixo não garante um bom fundo.",
      },
      {
        name: "Rendimento e regularidade",
        check:
          "Olhe os 12 meses e a consistência, mais que o último mês. Confira no relatório gerencial se o rendimento vem do resultado recorrente e não de venda de imóvel.",
      },
      {
        name: "Liquidez",
        check: "Volume médio diário negociado: quanto mais baixo, mais difícil e mais caro sair da posição.",
      },
      {
        name: "Diversificação",
        check: "Quantos imóveis, inquilinos ou devedores sustentam o rendimento: quanto menos, maior o risco de um só problema derrubá-lo.",
      },
      {
        name: "Custos e gestão",
        check: "Taxas de administração e de gestão consomem parte do rendimento. Leia o relatório gerencial, a fonte mais confiável do fundo.",
      },
    ],
  },
  {
    title: "Se for de tijolo",
    kind: "brick",
    items: [
      {
        name: "Vacância financeira",
        check:
          "Mais reveladora que a física: um fundo pode ter 0% de vacância física e 20% ou mais de financeira. Desconfie de quem divulga só a física. Compare com a média da região.",
      },
      {
        name: "Imóveis e inquilinos",
        check:
          "Qualidade e localização de cada imóvel, perfil dos inquilinos, duração e reajuste dos contratos, e se um inquilino só responde por muito da receita.",
      },
      {
        name: "Inadimplência",
        check: "Vacância baixa não basta: inquilinos que ocupam e não pagam também derrubam o rendimento.",
      },
    ],
  },
  {
    title: "Se for de papel",
    kind: "paper",
    items: [
      {
        name: "Indexador e spread",
        check:
          "IPCA+ ou CDI+, e quanto paga acima dos títulos públicos (NTN-B). Retorno muito acima da média costuma vir com risco acima da média.",
      },
      {
        name: "LTV e garantias",
        check: "Quanto menor o LTV, maior a garantia frente ao CRI. Veja também se há sobrecolateralização.",
      },
      {
        name: "Devedores e concentração",
        check:
          "Quem realmente deve em cada CRI: carteiras com muitos CRIs podem esconder concentração em um emissor ou setor. Cuidado com CRIs subordinados.",
      },
      {
        name: "Inadimplência e coobrigação",
        check: "Histórico de calotes e se o cedente assume o pagamento quando o devedor falha.",
      },
    ],
  },
];

export const PRICE_CEILING_CHECKLISTS: Record<PriceCeilingAsset, ChecklistGroup[]> = {
  stock: STOCK_CHECKLIST,
  fii: FII_CHECKLIST,
};

export interface ChecklistSource {
  label: string;
  url: string;
}

export const CHECKLIST_SOURCES: Record<PriceCeilingAsset, ChecklistSource[]> = {
  stock: [
    {
      label: "B3 Bora Investir",
      url: "https://borainvestir.b3.com.br/tipos-de-investimentos/renda-variavel/acoes/6-indicadores-para-comparar-acoes-de-empresas-do-mesmo-setor/",
    },
    { label: "brapi", url: "https://brapi.dev/blog/como-analisar-acoes-guia-iniciantes-2026" },
    { label: "brapi (Bazin)", url: "https://brapi.dev/blog/metodo-bazin-estrategia-renda-passiva-acoes-dividendos" },
    { label: "Renova Invest (Bazin)", url: "https://renovainvest.com.br/blog/decio-bazin-e-o-metodo-bazin/" },
  ],
  fii: [
    { label: "Status Invest", url: "https://statusinvest.com.br/noticias/fundos-imobiliarios-baratos-guia-p-vp/amp/" },
    { label: "Mais Retorno", url: "https://maisretorno.com/portal/10-indicadores-dos-fundos-imobiliarios-que-voce-precisa-conhecer-antes-de-investir" },
    { label: "Fundsexplorer", url: "https://www.fundsexplorer.com.br/artigos/vacancia-fisica/" },
    { label: "XP", url: "https://conteudos.xpi.com.br/?p=853686" },
    { label: "Genial", url: "https://analisa.genialinvestimentos.com.br/analises-e-resultados/fiis-de-papel-ainda-fazem-sentido/" },
    { label: "Renova Invest (devedores)", url: "https://renovainvest.com.br/blog/avaliar-concentracao-devedor-fiis-papel/" },
  ],
};
