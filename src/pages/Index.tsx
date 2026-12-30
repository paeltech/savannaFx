import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import "@/components/auth-layout/confirm-redirect";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import SiteHeader from "@/components/SiteHeader";
import PageFooter from "@/components/PageFooter";
import FAQ from "@/components/FAQ";
import HeroAct from "@/components/landing/HeroAct";
import MethodAct from "@/components/landing/MethodAct";
import SolutionsAct from "@/components/landing/SolutionsAct";
import { SavannaAct, WhyAct } from "@/components/landing/ApproachActs";
import { enter, SceneContext, useScrollCraft } from "@/components/landing/motion";
import { BrokerCard, PrinciplesSection, RiskSection, TraderClose } from "@/components/landing/sections";
import { ACTS, LEGACY_ACTS, offering, type StartId } from "@/components/landing/content";
import { clearDestination, restoreDestination } from "@/components/landing/learning-path";
import { jumpTo, useSceneMode, type SceneMode } from "@/components/landing/scroll";
import { useChrome } from "@/components/landing/use-chrome";
import { Headline, JumpLink } from "@/components/landing/ui";
import "@/components/landing/landing.css";

const Landing = ({ mode }: { mode: SceneMode }) => {
  const root = useRef<HTMLDivElement>(null);
  const { hash } = useLocation();
  const [focus, setFocus] = useState<{ id: StartId } | null>(null);
  const chrome = useChrome();
  useScrollCraft(root, mode.motion);

  useEffect(() => {
    restoreDestination();
    const raw = hash.slice(1);
    const id = LEGACY_ACTS[raw] ?? raw;
    if (ACTS.some((a) => a.id === id) || id === "contact" || id === "risk-disclosure") jumpTo(id, true);
    else window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <SceneContext.Provider value={mode}>
      <div ref={root} className={mode.motion ? "lp lp--live" : "lp"}>
        <a href="#content" className="lp-skip">
          Skip to content
        </a>
        <SiteHeader landing={chrome} />
        <main id="content" tabIndex={-1}>
          <HeroAct mode={mode} />

          <section id="start" className="lp-start theme-light" data-sc-act="flow">
            <div className="lp-wrap lp-start__grid">
              <Headline className="lp-h2 lp-h2--mid" lines="Start where you are." />
              <article className="lp-path" {...enter(100)}>
                <h3>New to trading?</h3>
                <p>Learn how forex works, what moves currency prices and how to understand risk before deciding whether trading is right for you.</p>
                <Link to={offering("courses").page} className="lp-path__cta">
                  Start learning
                  <ArrowRight aria-hidden="true" size={18} />
                </Link>
              </article>
              <article className="lp-path" {...enter(200)}>
                <h3>Already trading?</h3>
                <p>Get market analysis, explore potential trade ideas, use risk tools and refine your approach with guidance from experienced traders.</p>
                <JumpLink to="solutions" className="lp-path__cta" onJump={() => setFocus({ id: "analysis" })}>
                  Explore trading solutions
                  <ArrowRight aria-hidden="true" size={18} />
                </JumpLink>
              </article>
            </div>
          </section>

          <SolutionsAct focus={focus} />

          <WhyAct id="approach" compact />
          <SavannaAct />

          <MethodAct mode={mode} />
          <RiskSection />
          <PrinciplesSection />
          <BrokerCard />
          <FAQ />
          <TraderClose />
        </main>
        <PageFooter />
      </div>
    </SceneContext.Provider>
  );
};

const Index = () => {
  const { session, loading } = useSupabaseSession();
  const navigate = useNavigate();
  const mode = useSceneMode();

  useEffect(() => {
    if (!loading && session) {
      clearDestination();
      navigate("/dashboard", { replace: true });
    }
  }, [session, loading, navigate]);

  if (loading || session) return null;

  // The engine reads act types once, so a change of layout remounts the page.
  return <Landing key={`${mode.motion}-${mode.portrait}-${mode.wide}`} mode={mode} />;
};

export default Index;
