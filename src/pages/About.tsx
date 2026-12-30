import { Link } from "react-router-dom";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { BRAND_SIGNATURE, BROKERS_PATH, META, OFFERINGS, PATHWAY, TRADER_PROPOSITION } from "@/components/landing/content";
import { PageHero, SitePage } from "@/components/landing/SitePage";
import { CloseSection, PhilosophyBlock, PrinciplesSection, WhyBlock } from "@/components/landing/sections";
import { PrimaryAction, TextAction } from "@/components/landing/ui";

const About = () => {
  const { session } = useSupabaseSession();
  return (
    <SitePage meta={META.about}>
      <PageHero
        image="/scenes/hero-poster.webp"
        title={BRAND_SIGNATURE}
        text="Inspired by the African savanna, SavannaFX was created to give traders the knowledge, practical tools and guidance they need to navigate financial markets with greater understanding and discipline."
        actions={<PrimaryAction to="#approach">Explore our approach</PrimaryAction>}
      />

      <section id="approach" className="lp-section lp-approach theme-light">
        <div className="lp-wrap">
          <PhilosophyBlock />
          <WhyBlock />
          <div className="lp-pathway">
            <h3 className="lp-h3">{TRADER_PROPOSITION}</h3>
            <ol>
              {PATHWAY.map((step) => (
                <li key={step.verb}>
                  <strong>{step.verb}</strong>
                  <p>{step.text}</p>
                  <div>
                    {OFFERINGS.filter((o) => o.verb === step.verb).map((o) => (
                      <Link key={o.id} to={session ? o.to : o.page} className="lp-link">
                        {o.name}
                      </Link>
                    ))}
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <PrinciplesSection />

      <CloseSection
        title={["Knowledge changes", "everything."]}
        text="New to forex or already trading? Your next step starts with the right knowledge, tools and support."
      >
        <PrimaryAction to={session ? "/dashboard" : "/#start"}>Find your starting point</PrimaryAction>
        <TextAction to={BROKERS_PATH}>Explore broker partnerships</TextAction>
      </CloseSection>
    </SitePage>
  );
};

export default About;
