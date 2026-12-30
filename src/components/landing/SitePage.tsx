import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import ShieldContour from "@/components/brand/ShieldContour";
import SiteHeader from "@/components/SiteHeader";
import PageFooter from "@/components/PageFooter";
import type { PageMeta } from "./content";
import { HeroScene } from "./HeroAct";
import { enter, SceneContext, useScene, useScrollCraft } from "./motion";
import { HIGH_PRIORITY, jumpTo, useSceneMode, type SceneMode } from "./scroll";
import { Headline } from "./ui";

const META_TAGS = ['meta[name="description"]', 'meta[property="og:description"]', 'meta[name="twitter:description"]'];
const TITLE_TAGS = ['meta[property="og:title"]', 'meta[name="twitter:title"]'];

function usePageMeta({ title, description }: PageMeta) {
  useEffect(() => {
    const previousTitle = document.title;
    const tags = [
      ...META_TAGS.map((s) => [document.querySelector(s), description] as const),
      ...TITLE_TAGS.map((s) => [document.querySelector(s), title] as const),
    ]
      .filter(([el]) => el)
      .map(([el, value]) => {
        const previous = el.getAttribute("content");
        el.setAttribute("content", value);
        return () => el.setAttribute("content", previous);
      });
    document.title = title;
    return () => {
      document.title = previousTitle;
      tags.forEach((restore) => restore());
    };
  }, [title, description]);
}

interface SitePageProps {
  meta: PageMeta;
  quietCta?: boolean;
  children: ReactNode;
}

const Frame = ({ quietCta, children, mode }: Omit<SitePageProps, "meta"> & { mode: SceneMode }) => {
  const root = useRef<HTMLDivElement>(null);
  const { pathname, hash } = useLocation();
  useScrollCraft(root, mode.motion);

  useLayoutEffect(() => {
    const id = hash.slice(1);
    if (id && document.getElementById(id)) jumpTo(id, true);
    else window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return (
    <SceneContext.Provider value={mode}>
      <div ref={root} className={mode.motion ? "lp lp--live" : "lp"}>
        <a href="#content" className="lp-skip">
          Skip to content
        </a>
        <SiteHeader quietCta={quietCta} />
        <main id="content" tabIndex={-1}>
          {children}
        </main>
        <PageFooter />
      </div>
    </SceneContext.Provider>
  );
};

/** Frame for the public pages beyond the homepage. */
export const SitePage = ({ meta, ...rest }: SitePageProps) => {
  const mode = useSceneMode();
  usePageMeta(meta);
  // The engine reads its markup once. Width changes alone keep the page, and any half-filled form, in place.
  return <Frame key={String(mode.motion)} mode={mode} {...rest} />;
};

export const PageHero = ({
  label,
  title,
  text,
  actions,
  aside,
  image,
  scene,
}: {
  label?: string;
  title: string | string[];
  text: string;
  actions: ReactNode;
  aside?: ReactNode;
  image?: string;
  /** Opens on the layered savanna from the homepage. */
  scene?: boolean;
}) => {
  const ref = useRef<HTMLElement>(null);
  const mode = useScene();
  const kind = scene ? "scene" : aside ? "aside" : image ? "image" : "plain";
  return (
    <section ref={ref} className="lp-pagehero" data-kind={kind} data-sc-act="flow" data-track="exit">
      {scene ? (
        <HeroScene key={String(mode.portrait)} actRef={ref} portrait={mode.portrait} motion={mode.motion} />
      ) : (
        <div className="lp-pagehero__backdrop" aria-hidden="true">
          {image && <img className="lp-pagehero__image" src={image} alt="" {...HIGH_PRIORITY} />}
          <ShieldContour
            className="lp-pagehero__rings"
            centerX={aside ? 0.6 : 0.62}
            centerY={0.5}
            innerSize={200}
            spacing={68}
            strokeWidth={1.25}
            opacityRange={[0.75, 0.15]}
            reveal={mode.motion}
          />
          {image && <img className="lp-pagehero__mist" src="/scenes/hero-mist-800.webp" alt="" decoding="async" />}
        </div>
      )}
      <div className="lp-wrap lp-pagehero__grid">
        <div className="lp-pagehero__copy">
          {label && (
            <p className="lp-label" {...enter()}>
              {label}
            </p>
          )}
          <Headline as="h1" className="lp-h1" lines={title} delay={80} />
          <p className="lp-body lp-pagehero__text" {...enter(300)}>
            {text}
          </p>
          <div className="lp-actions" {...enter(400)}>
            {actions}
          </div>
        </div>
        {aside && (
          <div className="lp-pagehero__aside">
            <div {...enter(250)}>
              <div data-sc-tilt="5">{aside}</div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
