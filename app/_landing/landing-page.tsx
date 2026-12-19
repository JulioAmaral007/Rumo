import { FaqSection } from "./faq-section";
import { FeaturesSection } from "./features-section";
import { HouseSection } from "./house-section";
import { InvestSection } from "./invest-section";
import { LandingFooter } from "./landing-footer";
import { LandingHeader } from "./landing-header";
import { LandingHero } from "./landing-hero";
import { PainsSection } from "./pains-section";
import { PlansSection } from "./plans-section";
import { SimulatorSection } from "./simulator-section";
import { StickyCta } from "./sticky-cta";

/**
 * A landing page, a partir do design `Landing page · Rumo` do dono, com a ordem da página de referência
 * (visaomercado.com): promessa, a dor de quem se reconhece, como funciona (um simulador para mexer nos próprios
 * números), o tour do painel, a casa, investimentos, planos, dúvidas e o convite final.
 */
export function LandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-bg text-ink">
      <LandingHeader />
      <main>
        <LandingHero />
        <PainsSection />
        <SimulatorSection />
        <FeaturesSection />
        <HouseSection />
        <InvestSection />
        <PlansSection />
        <FaqSection />
      </main>
      <LandingFooter />
      <StickyCta />
    </div>
  );
}
