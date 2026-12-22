/**
 * Alongamentos e exercícios para a lordose lombar (hiperlordose): conteúdo fixo, como o plano. O que se guarda é só o
 * "feito" de cada dia, no registro do treino (ver {@link postureLogId}).
 *
 * A ideia que as fontes repetem: a pelve tomba para a frente quando o que fica na frente do quadril encurta (flexores
 * do quadril, quadríceps) e o que a segura fraqueja (abdômen, glúteo). Então se alonga o que encurtou e se fortalece o
 * que enfraqueceu, e a lombar não tem de compensar.
 *
 * Fontes (pesquisa de 2026-12-06): Healthline (5 exercícios para inclinação pélvica anterior), Tua Saúde
 * (hiperlordose), HSS e WebMD (core). As prescrições de séries e tempos são as que a fonte dá; onde ela não dá, é uma
 * sugestão conservadora, e nada substitui o fisioterapeuta.
 */

interface PostureMove {
  key: string;
  name: string;
  /** Quanto fazer, curto: "30 s × 3 por lado". */
  dose: string;
  /** Como fazer. */
  how: string;
  /** O erro que desfaz o efeito. */
  cue: string;
}

export interface PostureGroup {
  id: "stretch" | "strength";
  title: string;
  aside: string;
  intro: string;
  moves: PostureMove[];
}

/** Nenhuma ficha usa este prefixo: é o que separa a postura de um exercício do treino. */
const POSTURE_ID_PREFIX = "po-";

/**
 * O id de um grupo (alongar, fortalecer) no registro do treino. O "feito" do dia vai junto com as cargas (uma "repetição", sem carga),
 * para valer em qualquer aparelho e entrar no backup sem mudar o banco.
 */
export function postureLogId(groupId: PostureGroup["id"]): string {
  return `${POSTURE_ID_PREFIX}${groupId}`;
}

export function isPostureLogId(id: string): boolean {
  return id.startsWith(POSTURE_ID_PREFIX);
}

export const POSTURE_GROUPS: readonly PostureGroup[] = [
  {
    id: "stretch",
    title: "Alongar",
    aside: "todo dia, 5–10 min",
    intro: "O que encurta e puxa a pelve para a frente. Sem dor: é puxão, não beliscão.",
    moves: [
      {
        key: "flexor-quadril",
        name: "Flexor do quadril, em semiajoelhado",
        dose: "30 s × 3 por lado",
        how: "Um joelho no chão (com uma toalha embaixo) e o outro pé à frente. Contraia glúteo e abdômen para virar a pelve para baixo e só então avance o corpo até sentir a frente do quadril esticar.",
        cue: "Sem a pelve virada você só arqueia a lombar e o flexor nem é alongado.",
      },
      {
        key: "quadriceps",
        name: "Quadríceps, em pé",
        dose: "30 s × 2 por lado",
        how: "Em pé, apoiado numa parede, dobre o joelho e segure o pé atrás. Joelhos juntos, quadril empurrado levemente para a frente e abdômen firme.",
        cue: "Não deixe o bumbum projetar para trás nem a lombar arquear.",
      },
      {
        key: "crianca",
        name: "Posição da criança",
        dose: "30–60 s × 2",
        how: "De joelhos, sente nos calcanhares e estenda os braços à frente no chão, soltando a lombar. Respire fundo para as costelas de trás.",
        cue: "Se o quadril não chega nos calcanhares, deixe-o onde chega: sem forçar.",
      },
      {
        key: "gato-camelo",
        name: "Gato-camelo (mobilidade)",
        dose: "10 respirações",
        how: "Em quatro apoios, mãos sob os ombros e joelhos sob o quadril. Ao soltar o ar, arredonde a coluna e leve o queixo ao peito; ao puxar o ar, volte devagar à posição neutra.",
        cue: "Movimento lento, na pegada da respiração. Não force o fim da amplitude.",
      },
    ],
  },
  {
    id: "strength",
    title: "Fortalecer",
    aside: "3 a 4 vezes por semana",
    intro: "Abdômen e glúteo seguram a pelve no lugar. Sempre com a lombar neutra, sem compensar com as costas.",
    moves: [
      {
        key: "retroversao",
        name: "Retroversão da pelve",
        dose: "5 s × 10–20",
        how: "Deitado de barriga para cima, joelhos dobrados e pés no chão. Pressione a lombar contra o chão virando a pelve e segure 5 s antes de soltar.",
        cue: "O movimento é pequeno e vem do abdômen, não de empurrar com os pés.",
      },
      {
        key: "ponte",
        name: "Ponte (elevação de quadril)",
        dose: "5–10 s × 8–12, 3 séries",
        how: "Deitado, joelhos dobrados e pés na largura do quadril. Suba até ombros, quadril e joelhos formarem uma linha, apertando o glúteo no alto.",
        cue: "Subir demais arqueia a lombar e tira o trabalho do glúteo. Pare na linha reta.",
      },
      {
        key: "dead-bug",
        name: "Dead bug",
        dose: "8–10 por lado, 2–3 séries",
        how: "Deitado, braços para o teto e quadril e joelhos a 90°. Estenda o braço de um lado e a perna do outro, devagar, sem tirar a lombar do chão, e volte.",
        cue: "Se a lombar descola ou as costelas abrem, encurte o movimento.",
      },
      {
        key: "bird-dog",
        name: "Bird dog (perdigueiro)",
        dose: "5 s × 8–10 por lado, 2 séries",
        how: "Em quatro apoios, puxe o umbigo para a coluna e estenda a perna para trás, na linha do corpo, segurando. Depois alterne com o braço oposto.",
        cue: "Não arqueie a lombar nem levante a perna acima da linha do quadril.",
      },
      {
        key: "prancha",
        name: "Prancha",
        dose: "30–60 s × 3",
        how: "De bruços, apoiado nos antebraços e na ponta dos pés, corpo em linha reta, glúteo e abdômen contraídos.",
        cue: "Se o quadril cai e a lombar afunda, pare ali. Melhor menos tempo com a linha certa.",
      },
    ],
  },
];

/** A rotina em uma frase, e o que não é para fazer: para o aviso no fim do card. */
export const POSTURE_ROUTINE =
  "Alongar todo dia (de preferência uma vez de manhã e outra à noite) e fortalecer 3 a 4 vezes por semana, em dia de treino ou fora dele. Os efeitos aparecem em semanas: nas fontes, de imediato a cerca de 8 semanas.";
