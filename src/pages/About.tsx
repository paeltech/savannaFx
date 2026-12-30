import { Link } from "react-router-dom";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { SavannaAct, WhyAct } from "@/components/landing/ApproachActs";
import { BRAND_SIGNATURE, META, OFFERINGS, PATHWAY, TRADER_PROPOSITION } from "@/components/landing/content";
import { PageHero, SitePage } from "@/components/landing/SitePage";
import { PrinciplesSection, TraderClose } from "@/components/landing/sections";
import { enter } from "@/components/landing/motion";
import { Headline, PrimaryAction } from "@/components/landing/ui";

const About = () => {
  const { session } = useSupabaseSession();
  return (
    <SitePage meta={META.about}>
      <PageHero
        scene
        title={BRAND_SIGNATURE}
        text="Inspired by the African savanna, SavannaFX was created to give traders the knowledge, practical tools and guidance they need to navigate financial markets with greater understanding and discipline."
        actions={
          <PrimaryAction to="#approach" magnet>
            Explore our approach
          </PrimaryAction>
        }
      />

      <WhyAct id="approach" />
      <SavannaAct />

      <section className="lp-section lp-pathway" data-sc-act="flow">
        <div className="lp-wrap">
          <Headline className="lp-h2 lp-h2--mid" lines={TRADER_PROPOSITION} />
          <div className="lp-trail" data-track="enter" data-track-range="0.9 0.35">
            <ol>
              {PATHWAY.map((step, i) => (
                <li key={step.verb} {...enter(i * 90)}>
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
      <TraderClose to={session ? "/dashboard" : "/#start"} />
    </SitePage>
  );
};

export default About;
