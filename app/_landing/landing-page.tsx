import { DailySection } from "./daily-section";
import { FaqSection } from "./faq-section";
import { HeroSection } from "./hero-section";
import { HouseSection } from "./house-section";
import { InvestSection } from "./invest-section";
import { EXAMPLE_MONTH } from "./landing-data";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { getMonthLandscape } from "./month-landscapes";
import { MonthsSection } from "./months-section";
import { PlansSection } from "./plans-section";
import { WorkoutSection } from "./workout-section";

import "./landing.css";

const EXAMPLE_LANDSCAPE = getMonthLandscape(EXAMPLE_MONTH);

/**
 * A landing page, a partir dos designs "Landing · claro" e "Landing · escuro" do dono: a promessa com o mês num
 * mapa e a conta para mexer, os 12 meses, o dia a dia, os próximos meses, a casa, investimentos, treino, planos,
 * dúvidas e o convite final.
 */
export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      <LandingHeader />
      <main>
        <HeroSection />
        <DailySection landscape={EXAMPLE_LANDSCAPE} />
        <MonthsSection />
        <HouseSection />
        <InvestSection />
        <WorkoutSection />
        <PlansSection />
        <FaqSection />
      </main>
      <LandingFooter />
    </div>
  );
}
