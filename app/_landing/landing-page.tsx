import { DailySection } from "./daily-section";
import { FaqSection } from "./faq-section";
import { HeroSection } from "./hero-section";
import { HouseSection } from "./house-section";
import { InvestSection } from "./invest-section";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { MonthsSection } from "./months-section";
import { PlansSection } from "./plans-section";

/**
 * A landing page, a partir dos designs "Landing · claro" e "Landing · escuro" do dono: a promessa com a conta do mês
 * para mexer, a diferença entre os meses, o dia a dia, os próximos meses, a casa, investimentos, planos, dúvidas e o
 * convite final.
 */
export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      <LandingHeader />
      <main>
        <HeroSection />
        <DailySection />
        <MonthsSection />
        <HouseSection />
        <InvestSection />
        <PlansSection />
        <FaqSection />
      </main>
      <LandingFooter />
    </div>
  );
}
