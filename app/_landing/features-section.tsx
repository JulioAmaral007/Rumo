import { BillsFeature, CalendarFeature, ForecastFeature, InstallmentsFeature, SurplusFeature } from "./feature-cards";
import { SectionIntro, WRAP } from "./landing-ui";

/**
 * "Tudo num painel": cada card é uma pergunta de todo mês e a resposta que o painel dá, como o tour de telas da página
 * de referência. A grade está em `.landing-bento` (globals.css).
 */
export function FeaturesSection() {
  return (
    <section id="recursos" className={`${WRAP} flex scroll-mt-6 flex-col gap-12 pb-28 pt-14`}>
      <SectionIntro
        eyebrow="Tudo num painel"
        title="Cada card responde uma pergunta de todo mês."
        aside="Os dias, as contas, as parcelas, os próximos meses e a sobra, com a mesma cor para a mesma coisa em todo o app."
      />
      <div className="landing-bento">
        <CalendarFeature />
        <BillsFeature />
        <InstallmentsFeature />
        <ForecastFeature />
        <SurplusFeature />
      </div>
    </section>
  );
}
