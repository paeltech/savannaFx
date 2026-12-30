import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import "@/components/auth-layout/confirm-redirect";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import SiteHeader from "@/components/SiteHeader";
import PageFooter from "@/components/PageFooter";
import FAQ from "@/components/FAQ";
import HeroAct from "@/components/landing/HeroAct";
import RealityAct from "@/components/landing/RealityAct";
import MethodAct from "@/components/landing/MethodAct";
import PrinciplesAct from "@/components/landing/PrinciplesAct";
import RiskAct from "@/components/landing/RiskAct";
import InsideAct from "@/components/landing/InsideAct";
import PathAct from "@/components/landing/PathAct";
import LessonRail from "@/components/landing/LessonRail";
import { ACTS, type ActId } from "@/components/landing/content";
import {
  clearDestination,
  restoreDestination,
  setDestination,
  startFor,
  useLearningPath,
} from "@/components/landing/learning-path";
import { jumpTo, useSceneMode, useScrollCraft, type SceneMode } from "@/components/landing/scroll";
import { useChrome } from "@/components/landing/use-chrome";
import "@/components/landing/landing.css";

const Landing = ({ mode }: { mode: SceneMode }) => {
  const root = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [path, update] = useLearningPath();
  const chrome = useChrome();
  useScrollCraft(root);

  useEffect(() => {
    restoreDestination();
    const id = hash.slice(1);
    if (ACTS.some((a) => a.id === id)) jumpTo(id, true);
    else window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
    // Only on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const start = () => {
    setDestination(startFor(path).to);
    navigate("/signup");
  };
  const login = () => {
    // Without a chosen start, members keep their usual destination.
    if (path.start) setDestination(startFor(path).to);
    navigate("/login");
  };

  const marked: ActId[] = [];
  if (path.principle) marked.push("principles");
  if (path.risk != null) marked.push("risk");
  if (path.start) marked.push("inside");

  return (
    <div ref={root} className="lp">
      <a href="#lesson" className="lp-skip">
        Skip to content
      </a>
      <SiteHeader
        onOpenSignup={start}
        onOpenLogin={login}
        landing={{
          theme: chrome.headerTheme,
          ground: chrome.headerGround,
          solid: chrome.solid,
          hideCta: chrome.ctaVisible,
          current: chrome.current,
          marked,
        }}
      />
      <LessonRail current={chrome.current} theme={chrome.railTheme} marked={marked} />
      <main id="lesson" tabIndex={-1}>
        <HeroAct mode={mode} onStart={start} />
        <RealityAct />
        <MethodAct mode={mode} />
        <PrinciplesAct mode={mode} value={path.principle} onChange={(principle) => update({ principle })} />
        <RiskAct value={path.risk} onChange={(risk) => update({ risk })} />
        <InsideAct mode={mode} value={path.start} onChange={(s) => update({ start: s })} />
        <FAQ start={path.start} />
        <PathAct mode={mode} path={path} onStart={start} onLogin={login} />
      </main>
      <PageFooter />
    </div>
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
