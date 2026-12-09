/**
 * O plano de treino: as quatro sessões da semana e os exercícios de cada uma. É conteúdo fixo do app (vem do
 * `exercicios.json` do antigo app Treino); o que a pessoa faz em cada dia fica no banco (`workout_logs`).
 *
 * O id de um exercício nos registros é `<sessão>-<chave>` (ex.: "pe-extensora"), o mesmo do app Treino, para o
 * histórico importado de lá cair no lugar certo. Mudar uma chave aqui desliga o histórico daquele exercício; para
 * mover um exercício de sessão ou juntar dois, use `LOG_ID_OVERRIDES`.
 */

export type SessionId = "pe" | "pu" | "pl" | "cp";

/** Os grupos musculares em que o volume semanal é contado. */
export const MUSCLES = [
  "chest",
  "back",
  "shoulderFront",
  "shoulderSide",
  "shoulderRear",
  "biceps",
  "triceps",
  "quads",
  "hamstrings",
  "glutes",
  "calves",
  "core",
] as const;

export type Muscle = (typeof MUSCLES)[number];

export const MUSCLE_LABELS: Readonly<Record<Muscle, string>> = {
  chest: "Peitoral",
  back: "Dorsais",
  shoulderFront: "Ombro anterior",
  shoulderSide: "Ombro lateral",
  shoulderRear: "Ombro posterior",
  biceps: "Bíceps",
  triceps: "Tríceps",
  quads: "Quadríceps",
  hamstrings: "Posterior de coxa",
  glutes: "Glúteo",
  calves: "Panturrilha",
  core: "Abdômen",
};

/** Quanto cada série vale para o músculo: 1 é série direta, 0,5 é indireta (o supino conta meia série de tríceps). */
export type MuscleCredits = Readonly<Partial<Record<Muscle, 1 | 0.5>>>;

export interface PlanExercise {
  key: string;
  name: string;
  /** Séries válidas (só conta a série na carga de trabalho, com no máximo 3 repetições sobrando). */
  sets: number;
  /** A faixa de repetições, como "8–12"; o último número é o topo, que dispara a sugestão de subir a carga. */
  reps: string;
  rir: string;
  /** Os músculos que o exercício trabalha, para contar as séries da semana. */
  muscles: MuscleCredits;
  /** Os percentuais (50%, 80%) são da carga de trabalho do dia: o app mostra o peso de cada um. */
  warmup: { text: string; none: boolean };
  note?: string;
  /** Precisa de liberação de fisioterapeuta ou ortopedista antes de entrar (escoliose). */
  flag?: boolean;
  restSeconds: number;
  restLabel: string;
}

export interface PlanAside {
  title: string;
  /** `caution`: é um aviso de saúde, não uma dica. */
  tone: "neutral" | "caution";
  paragraphs: { lead?: string; text: string }[];
  list: { text: string; hint: string }[];
}

export interface PlanSession {
  id: SessionId;
  /** O nome curto, nos botões e na semana. */
  tab: string;
  title: string;
  /** Em quais dias da semana cai, por extenso curto. */
  days: string;
  /** Pernas pedem um aumento de carga maior (5–10%) que o tronco (2,5–5%). */
  lowerBody: boolean;
  warmup: string | null;
  exercises: PlanExercise[];
  aside: PlanAside | null;
}

const RAMP = "2 séries · 50% × 6–8 → 80% × 3–4";
const ONE_RAMP = "1 série · 80% × 3–4";
const WORKED = "não precisa — músculo já trabalhado";

/** Os mesmos músculos em vários exercícios: supinos, puxadas e remadas. */
const PRESS: MuscleCredits = { chest: 1, shoulderFront: 0.5, triceps: 0.5 };
const PULL: MuscleCredits = { back: 1, biceps: 0.5, shoulderRear: 0.5 };

export const SESSIONS: readonly PlanSession[] = [
  {
    id: "pe",
    tab: "Perna",
    title: "Perna",
    days: "Ter + Sex",
    lowerBody: true,
    warmup: null,
    exercises: [
      {
        key: "extensora",
        name: "Cadeira extensora",
        sets: 3,
        reps: "10–15",
        rir: "RIR 1–2",
        muscles: { quads: 1 },
        warmup: { text: RAMP, none: false },
        note: "Primeiro exercício: é aqui que joelho e quadríceps aquecem para o resto da sessão.",
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "flexora",
        name: "Cadeira flexora sentada",
        sets: 4,
        reps: "8–12",
        rir: "RIR 1",
        muscles: { hamstrings: 1 },
        warmup: { text: RAMP, none: false },
        note: "Sentada, não deitada: quadril flexionado alonga os isquiotibiais sob tensão.",
        restSeconds: 120,
        restLabel: "2 min",
      },
      {
        key: "legpress",
        name: "Leg press",
        sets: 4,
        reps: "8–12",
        rir: "RIR 1–2",
        muscles: { quads: 1, glutes: 0.5 },
        warmup: { text: ONE_RAMP, none: false },
        note: "Faixa subiu de 6–10 para 8–12: com o quadríceps pré-cansado pela extensora, a carga absoluta cai — o que também alivia a lombar. Pés um pouco altos na plataforma para mais glúteo. Sem retroversão de pelve no fundo.",
        restSeconds: 150,
        restLabel: "2–3 min",
      },
      {
        key: "abdutora",
        name: "Cadeira abdutora",
        sets: 3,
        reps: "12–20",
        rir: "RIR 1",
        muscles: { glutes: 1 },
        warmup: { text: ONE_RAMP, none: false },
        note: "Tronco inclinado à frente, antebraços nos joelhos: recruta também as fibras superiores do glúteo máximo. Amplitude completa, sem isometria no pico.",
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "panturrilha",
        name: "Panturrilha",
        sets: 3,
        reps: "8–12",
        rir: "RIR 0–1",
        muscles: { calves: 1 },
        warmup: { text: ONE_RAMP, none: false },
        note: "No leg press ou sentada. Pausa de 2 s no alongamento, não no encurtamento.",
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "abdominal",
        name: "Abdominal na polia ou supra com peso",
        sets: 3,
        reps: "10–15",
        rir: "RIR 1",
        muscles: { core: 1 },
        warmup: { text: "não precisa — 1ª série válida com carga conservadora", none: true },
        note: "Carga progressiva. Flexão de tronco sob resistência — alternativas no Extra.",
        flag: true,
        restSeconds: 60,
        restLabel: "60 s",
      },
    ],
    aside: {
      title: "Mesma sessão nos dois dias",
      tone: "neutral",
      paragraphs: [
        {
          text: "Terça e sexta são idênticas. O registro guarda por data, então na sexta o “anterior” mostra o que você fez na terça.",
        },
        {
          lead: "Sem leg press:",
          text: "búlgaro com halteres, 3 × 8–12 por perna — 3 e não 4, porque cansa bem mais por série. Depois disso, hack ou Smith com os pés à frente. Evite agachamento livre sem liberação.",
        },
      ],
      list: [],
    },
  },
  {
    id: "pu",
    tab: "Empurrar",
    title: "Empurrar",
    days: "Qua",
    lowerBody: false,
    warmup: "Mobilidade de ombro com elástico 1 × 20 · manguito rotação externa na polia 2 × 15",
    exercises: [
      {
        key: "supinoinc",
        name: "Supino inclinado com halteres",
        sets: 4,
        reps: "6–10",
        rir: "RIR 1–2",
        muscles: PRESS,
        warmup: { text: RAMP, none: false },
        note: "Descer até alongamento confortável do peitoral.",
        restSeconds: 150,
        restLabel: "2–3 min",
      },
      {
        key: "crucifixo",
        name: "Crucifixo voador ou crossover",
        sets: 3,
        reps: "10–15",
        rir: "RIR 1",
        muscles: { chest: 1 },
        warmup: { text: WORKED, none: true },
        note: "Sem isometria no pico — controlar a fase alongada.",
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "desenv",
        name: "Desenvolvimento máquina",
        sets: 3,
        reps: "8–12",
        rir: "RIR 1–2",
        muscles: { shoulderFront: 1, shoulderSide: 0.5, triceps: 0.5 },
        warmup: { text: ONE_RAMP, none: false },
        restSeconds: 120,
        restLabel: "2 min",
      },
      {
        key: "elevlat",
        name: "Elevação lateral",
        sets: 4,
        reps: "12–20",
        rir: "RIR 0–1",
        muscles: { shoulderSide: 1 },
        warmup: { text: WORKED, none: true },
        note: "Mesmo exercício da segunda: o histórico é um só.",
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "tricorda",
        name: "Tríceps corda na polia",
        sets: 3,
        reps: "10–15",
        rir: "RIR 0–1",
        muscles: { triceps: 1 },
        warmup: { text: "não precisa — tríceps já trabalhado nos supinos", none: true },
        note: "Cotovelos colados ao corpo, abra a corda no fim do movimento. Suba até o antebraço passar da horizontal para pegar a fase alongada.",
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "panturrilhasent",
        name: "Panturrilha sentada",
        sets: 3,
        reps: "12–20",
        rir: "RIR 0–1",
        muscles: { calves: 1 },
        warmup: { text: ONE_RAMP, none: false },
        note: "Entrou para a panturrilha chegar a 9 séries na semana. Pausa de 2 s no alongamento.",
        restSeconds: 60,
        restLabel: "60 s",
      },
    ],
    aside: null,
  },
  {
    id: "pl",
    tab: "Puxar",
    title: "Puxar",
    days: "Qui",
    lowerBody: false,
    warmup: null,
    exercises: [
      {
        key: "puxadaalta",
        name: "Puxada alta na polia (pegada aberta)",
        sets: 4,
        reps: "8–12",
        rir: "RIR 1–2",
        muscles: PULL,
        warmup: { text: RAMP, none: false },
        note: "Pegada pronada, um pouco mais aberta que os ombros. Deixe os braços estenderem por completo em cima para alongar o dorsal. Tronco levemente inclinado para trás, sem balançar para puxar.",
        restSeconds: 150,
        restLabel: "2–3 min",
      },
      {
        key: "serrote",
        name: "Serrote com peito apoiado",
        sets: 3,
        reps: "8–12",
        rir: "RIR 1–2",
        muscles: PULL,
        warmup: { text: ONE_RAMP, none: false },
        note: "Peito apoiado em banco inclinado a ~45°. A versão clássica, com joelho no banco e tronco suspenso, impõe carga assimétrica ao tronco em semi-flexão.",
        flag: true,
        restSeconds: 120,
        restLabel: "2 min",
      },
      {
        key: "remadabaixa",
        name: "Remada baixa com triângulo",
        sets: 3,
        reps: "10–15",
        rir: "RIR 1",
        muscles: PULL,
        warmup: { text: WORKED, none: true },
        note: "Tronco estável, sem oscilação lombar.",
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "pullover",
        name: "Pull-over na polia",
        sets: 3,
        reps: "12–15",
        rir: "RIR 1",
        muscles: { back: 1 },
        warmup: { text: WORKED, none: true },
        note: "Braço estendido. Vetor diferente das remadas — não é redundância.",
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "roscaw",
        name: "Rosca direta barra W",
        sets: 3,
        reps: "8–12",
        rir: "RIR 1",
        muscles: { biceps: 1 },
        warmup: { text: ONE_RAMP, none: false },
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "martelo",
        name: "Rosca martelo ou alternada",
        sets: 2,
        reps: "12–15",
        rir: "RIR 0–1",
        muscles: { biceps: 1 },
        warmup: { text: WORKED, none: true },
        restSeconds: 60,
        restLabel: "60 s",
      },
    ],
    aside: null,
  },
  {
    id: "cp",
    tab: "Extra",
    title: "Complementar",
    days: "Seg",
    lowerBody: false,
    warmup: null,
    exercises: [
      {
        key: "puxneutra",
        name: "Puxada neutra",
        sets: 3,
        reps: "8–12",
        rir: "RIR 1–2",
        muscles: PULL,
        warmup: { text: RAMP, none: false },
        restSeconds: 120,
        restLabel: "2 min",
      },
      {
        key: "supinomaq",
        name: "Supino máquina",
        sets: 3,
        reps: "8–12",
        rir: "RIR 1–2",
        muscles: PRESS,
        warmup: { text: ONE_RAMP, none: false },
        note: "Veio da quarta: o peito passa a ter dois dias na semana, com cerca de 6 séries em cada.",
        restSeconds: 120,
        restLabel: "2 min",
      },
      {
        key: "crossover",
        name: "Crossover polia baixa ou peck deck",
        sets: 3,
        reps: "12–15",
        rir: "RIR 1",
        muscles: { chest: 1 },
        warmup: { text: ONE_RAMP, none: false },
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "elevlat",
        name: "Elevação lateral",
        sets: 4,
        reps: "12–20",
        rir: "RIR 0–1",
        muscles: { shoulderSide: 1 },
        warmup: { text: ONE_RAMP, none: false },
        note: "Mesmo exercício da quarta: o histórico é um só.",
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "crucinv",
        name: "Crucifixo invertido voador",
        sets: 3,
        reps: "12–20",
        rir: "RIR 1",
        muscles: { shoulderRear: 1 },
        warmup: { text: WORKED, none: true },
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "scott",
        name: "Rosca Scott",
        sets: 3,
        reps: "8–12",
        rir: "RIR 1",
        muscles: { biceps: 1 },
        warmup: { text: ONE_RAMP, none: false },
        restSeconds: 90,
        restLabel: "90 s",
      },
      {
        key: "frances",
        name: "Tríceps francês na corda",
        sets: 3,
        reps: "12–15",
        rir: "RIR 0–1",
        muscles: { triceps: 1 },
        warmup: { text: ONE_RAMP, none: false },
        restSeconds: 60,
        restLabel: "60 s",
      },
      {
        key: "elevpernas",
        name: "Elevação de pernas",
        sets: 3,
        reps: "10–15",
        rir: "RIR 1",
        muscles: { core: 1 },
        warmup: { text: WORKED, none: true },
        note: "Banco ou suspenso. Progredir com peso entre os pés depois de 15 repetições.",
        restSeconds: 60,
        restLabel: "60 s",
      },
    ],
    aside: {
      title: "Abdômen e flexão lombar",
      tone: "caution",
      paragraphs: [
        {
          text: "Abdominal com carga é flexão de tronco sob resistência. Confirmar com seu profissional. Se não for indicado, nesta ordem:",
        },
      ],
      list: [
        { text: "Máquina de abdominal", hint: "trajetória guiada" },
        { text: "Ab wheel a partir do joelho", hint: "anti-extensão" },
        { text: "Prancha com peso nas costas", hint: "progredir carga, não tempo" },
      ],
    },
  },
];

/** Os cinco dias de treino da semana e a sessão de cada um. Sábado e domingo são descanso e cardio. */
export const WEEK_PLAN: readonly { weekday: number; label: string; session: SessionId }[] = [
  { weekday: 1, label: "Seg", session: "cp" },
  { weekday: 2, label: "Ter", session: "pe" },
  { weekday: 3, label: "Qua", session: "pu" },
  { weekday: 4, label: "Qui", session: "pl" },
  { weekday: 5, label: "Sex", session: "pe" },
];

/**
 * Exercícios cujo registro fica sob o id de outra sessão: o supino máquina mudou da quarta para a segunda, e a
 * elevação lateral é a mesma nos dois dias. Assim o histórico de cada um continua inteiro, sem migrar o banco
 * (os registros antigos da elevação lateral da segunda, em "cp-elevlat", se juntam com `supabase/merge-elevlat-history.sql`).
 */
const LOG_ID_OVERRIDES: Readonly<Record<string, string>> = {
  "cp-supinomaq": "pu-supinomaq",
  "cp-elevlat": "pu-elevlat",
};

export function getSession(id: SessionId): PlanSession {
  const session = SESSIONS.find((item) => item.id === id);
  if (!session) throw new Error(`Sessão desconhecida: ${id}`);
  return session;
}

/** O id sob o qual o registro do exercício é guardado. */
export function exerciseIdOf(session: SessionId, key: string): string {
  const id = `${session}-${key}`;
  return LOG_ID_OVERRIDES[id] ?? id;
}

/** Um id que veio de fora (backup do app Treino) no id em que o registro vive hoje. */
export function storedExerciseId(id: string): string {
  return LOG_ID_OVERRIDES[id] ?? id;
}

export function totalSets(session: PlanSession): number {
  return session.exercises.reduce((sum, exercise) => sum + exercise.sets, 0);
}

interface IndexedExercise {
  name: string;
  /** A posição no plano inteiro: a ordem em que os registros aparecem. */
  order: number;
  session: PlanSession;
  exercise: PlanExercise;
}

/** Os dados do plano de cada exercício pelo id do registro: nome, ordem e a que sessão pertence. */
export const EXERCISE_INDEX: ReadonlyMap<string, IndexedExercise> = (() => {
  const index = new Map<string, IndexedExercise>();
  for (const session of SESSIONS) {
    for (const exercise of session.exercises) {
      const id = exerciseIdOf(session.id, exercise.key);
      // Um exercício que aparece em duas sessões (a elevação lateral) vale pela primeira.
      if (index.has(id)) continue;
      index.set(id, { name: exercise.name, order: index.size, session, exercise });
    }
  }
  return index;
})();
