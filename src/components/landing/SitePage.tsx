import { useEffect, useLayoutEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import ShieldContour from "@/components/brand/ShieldContour";
import SiteHeader from "@/components/SiteHeader";
import PageFooter from "@/components/PageFooter";
import type { PageMeta } from "./content";
import { jumpTo } from "./scroll";
import "./landing.css";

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

/** Frame for the public pages beyond the homepage. */
export const SitePage = ({ meta, quietCta, children }: { meta: PageMeta; quietCta?: boolean; children: ReactNode }) => {
  const { pathname, hash } = useLocation();
  usePageMeta(meta);

  useLayoutEffect(() => {
    const id = hash.slice(1);
    if (id && document.getElementById(id)) jumpTo(id, true);
    else window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
  }, [pathname, hash]);

  return (
    <div className="lp lp--page">
      <a href="#content" className="lp-skip">
        Skip to content
      </a>
      <SiteHeader quietCta={quietCta} />
      <main id="content" tabIndex={-1}>
        {children}
      </main>
      <PageFooter />
    </div>
  );
};

export const PageHero = ({
  label,
  title,
  text,
  actions,
  aside,
  image,
}: {
  label?: string;
  title: ReactNode;
  text: string;
  actions: ReactNode;
  aside?: ReactNode;
  image?: string;
}) => (
  <section className="lp-pagehero" data-aside={aside ? "true" : "false"}>
    {image && <img className="lp-pagehero__image" src={image} alt="" />}
    {!aside && (
      <ShieldContour
        className="lp-pagehero__rings"
        centerX={0.72}
        centerY={0.55}
        innerSize={200}
        spacing={68}
        strokeWidth={1.25}
        opacityRange={[0.75, 0.15]}
      />
    )}
    <div className="lp-wrap lp-pagehero__grid">
      <div>
        {label && <p className="lp-label">{label}</p>}
        <h1 className="lp-h1">{title}</h1>
        <p className="lp-body lp-pagehero__text">{text}</p>
        <div className="lp-actions">{actions}</div>
      </div>
      {aside}
    </div>
  </section>
);
