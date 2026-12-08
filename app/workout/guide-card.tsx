import { BookOpen, ChevronDown, TriangleAlert } from "lucide-react";

import { Card, CardHeader } from "@/components/ui/card";
import { cn } from "@/lib/utils";

/** O texto fixo do sistema de treino: como ler a sessão, progredir, ajustar e descansar. */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group self-start rounded-[20px] border border-line px-[18px] py-3.5 open:bg-sunken">
      <summary className="flex min-h-8 cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold text-ink [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="h-4 w-4 flex-none text-muted transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="mt-3 space-y-3 text-[13.5px] text-muted">{children}</div>
    </details>
  );
}

function Table({ head, rows, className }: { head: [string, string]; rows: [string, string][]; className?: string }) {
  return (
    <table className={cn("w-full text-left text-[13px]", className)}>
      <thead>
        <tr className="eyebrow text-[11px]">
          <th className="pb-1.5 font-medium">{head[0]}</th>
          <th className="pb-1.5 font-medium">{head[1]}</th>
        </tr>
      </thead>
      <tbody>
        {rows.map(([first, second]) => (
          <tr key={first} className="border-t border-line align-top">
            <td className="py-1.5 pr-4 font-medium text-ink">{first}</td>
            <td className="py-1.5">{second}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const WEEK: [string, string][] = [
  ["Seg", "Complementar"],
  ["Ter", "Perna"],
  ["Qua", "Empurrar"],
  ["Qui", "Puxar"],
  ["Sex", "Perna"],
  ["Sáb", "Descanso · cardio"],
  ["Dom", "Descanso · cardio"],
];

const WEEKLY_SETS: [string, string][] = [
  ["Dorsais", "16"],
  ["Quadríceps", "14"],
  ["Bíceps", "~14"],
  ["Peitoral", "13"],
  ["Tríceps", "~11"],
  ["Glúteo", "~10"],
  ["Ombro anterior", "~9"],
  ["Core", "9"],
  ["Ombro lateral", "~8"],
  ["Isquiotibiais", "8"],
  ["Panturrilha", "6"],
  ["Ombro posterior", "~6"],
];

export function GuideCard({ className }: { className?: string }) {
  return (
    <Card id="guia" className={cn("@container flex flex-col lg:h-[36rem]", className)}>
      <CardHeader variant="panel" icon={BookOpen} title="Sistema" aside="progressão · deload" />

      <div className="scroll-pill grid content-start gap-3 lg:-mr-3 lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pr-3 @3xl:grid-cols-2">
        <Section title="Semana e séries semanais">
          <Table head={["Dia", "Sessão"]} rows={WEEK} />
          <p>
            <strong className="font-semibold text-ink">Séries semanais</strong> — contagem fracionada: séries indiretas
            valem 0,5 (supino conta meia série para tríceps e ombro anterior; puxadas e remadas, para bíceps e ombro
            posterior; leg press, para glúteo).
          </p>
          <Table head={["Grupo", "Séries"]} rows={WEEKLY_SETS} />
          <p>
            Os grupos mais baixos — isquiotibiais, panturrilha e ombro posterior — são os candidatos a receber mais
            séries na próxima revisão.
          </p>
        </Section>

        <Section title="Série válida">
          <p>
            Só conta no volume semanal a série feita na carga de trabalho e encerrada com{" "}
            <strong className="font-semibold text-ink">no máximo 3 repetições sobrando</strong> (RIR 0–3). Aquecimento
            não conta. Série que termina com 5 ou mais repetições na reserva também não conta.
          </p>
          <p>Os números grandes em cada exercício são séries válidas. O aquecimento vem antes e fica fora dessa conta.</p>
        </Section>

        <Section title="Aquecimento">
          <p>
            O que prepara para a série válida é o aquecimento <strong className="font-semibold text-ink">específico</strong>{" "}
            — o próprio exercício com carga menor. Cardio antes é opcional: 5 min ajudam em dia frio, mas não substituem
            as séries de rampa.
          </p>
          <Table
            head={["Situação", "Aquecimento"]}
            rows={[
              ["Primeiro exercício de um músculo na sessão", "2 · 50% × 6–8 → 80% × 3–4"],
              ["Músculo já aquecido, mas carga ou padrão mudam", "1 · 80% × 3–4"],
              ["Isolador de músculo já trabalhado", "nenhum"],
            ]}
          />
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              Percentuais da <strong className="font-semibold text-ink">carga de trabalho do dia</strong>, não do seu
              máximo. O app mostra o peso de cada um assim que há uma carga digitada ou registrada.
            </li>
            <li>Longe da falha, descanso de 30–60 s. A ideia é preparar sem cansar.</li>
            <li>Faltou tempo? Corte primeiro o aquecimento dos isoladores. O do primeiro exercício nunca.</li>
          </ul>
        </Section>

        <Section title="Progressão dupla">
          <p>Cada exercício tem uma faixa de repetições. Você progride dentro da faixa antes de progredir na carga.</p>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Comece na carga em que consegue o <strong className="font-semibold text-ink">limite inferior</strong> da
              faixa com o RIR prescrito.
            </li>
            <li>A cada sessão, tente adicionar 1 repetição em pelo menos uma série.</li>
            <li>
              Quando atingir o <strong className="font-semibold text-ink">limite superior em todas as séries</strong>{" "}
              mantendo o RIR, aumente a carga. O app avisa quando o topo da faixa foi batido.
            </li>
            <li>
              Incremento: <strong className="font-semibold text-ink">2,5–5%</strong> em superiores,{" "}
              <strong className="font-semibold text-ink">5–10%</strong> em inferiores. As repetições caem para perto do
              limite inferior — isso é esperado.
            </li>
          </ol>
        </Section>

        <Section title="RIR — repetições na reserva">
          <Table
            head={["Valor", "Significado"]}
            rows={[
              ["0", "Falha concêntrica"],
              ["1", "Conseguiria mais 1 repetição"],
              ["2", "Conseguiria mais 2 repetições"],
              ["3", "Conseguiria mais 3 repetições"],
            ]}
          />
          <p>Estimar RIR melhora com prática. Subestimar — achar que tem 2 quando tem 4 — é o erro mais comum.</p>
        </Section>

        <Section title="Quando ajustar">
          <Table
            head={["Situação", "Ação"]}
            rows={[
              ["Progrediu reps ou carga", "Nada. Continue."],
              ["Estagnou 2 sessões", "Nada ainda — variação normal."],
              ["Estagnou 3 sessões", "Checar sono, alimentação e adesão antes de mexer no treino."],
              ["Estagnou 3 sessões, sono e dieta ok", "Adicionar 1 série ou trocar por variação do mesmo padrão."],
              ["Regrediu em vários exercícios", "Fadiga acumulada. Deload."],
              ["Dor articular persistente", "Reduzir carga e amplitude. Se persistir, avaliação profissional."],
            ]}
          />
        </Section>

        <Section title="Deload">
          <p>
            <strong className="font-semibold text-ink">Quando:</strong> a cada 6–8 semanas, ou antes se aparecerem dois
            ou mais sinais — queda de desempenho generalizada, sono ruim persistente, desconforto articular acumulado,
            queda acentuada de motivação.
          </p>
          <p>
            <strong className="font-semibold text-ink">Como:</strong> manter as cargas, cortar as séries pela metade, RIR
            3–4, por uma semana. Não é folga — é manutenção com baixa fadiga.
          </p>
        </Section>

        <Section title="Cardio">
          <ul className="list-disc space-y-1.5 pl-5">
            <li>
              <strong className="font-semibold text-ink">Modalidade</strong> — bicicleta, elíptico ou caminhada
              inclinada em vez de corrida.
            </li>
            <li>
              <strong className="font-semibold text-ink">Timing</strong> — não colar sessão longa antes ou depois dos
              dias de perna.
            </li>
            <li>
              <strong className="font-semibold text-ink">Frequência</strong> — 2–3 dias de 30–40 min. Sábado e domingo
              são o melhor encaixe.
            </li>
            <li>
              <strong className="font-semibold text-ink">Hipertrofia</strong> — não é prejudicada pelo aeróbio. O ajuste
              é de tempo e recuperação, não de fisiologia.
            </li>
          </ul>
        </Section>
      </div>

      {/* O aviso fica fora da área que rola: tem que estar sempre à vista. */}
      <p className="mt-5 flex items-start gap-2.5 rounded-[14px] border border-bad/40 px-4 py-3.5 text-[13px] text-muted">
        <TriangleAlert className="mt-0.5 h-4 w-4 flex-none text-bad" aria-hidden />
        <span>
          <strong className="font-semibold text-bad">Escoliose.</strong> Plano montado na configuração conservadora
          quanto à carga na coluna. Os itens marcados em âmbar precisam de liberação de fisioterapeuta ou ortopedista
          antes de entrar. Nada aqui constitui avaliação ou diagnóstico médico.
        </span>
      </p>
    </Card>
  );
}
