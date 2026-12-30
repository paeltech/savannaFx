import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight } from "lucide-react";
import ShieldContour from "@/components/brand/ShieldContour";
import { prefersReducedMotion } from "@/vendor/scrollcraft";
import { offering, STARTS, type StartId } from "./content";
import { enter, useScene } from "./motion";
import { ProductSlot } from "./sections";
import { Headline, JumpLink } from "./ui";

const tools = offering("tools");
const clampIndex = (i: number) => Math.max(0, Math.min(i, STARTS.length - 1));

const behavior = (): ScrollBehavior => (prefersReducedMotion() ? ("instant" as ScrollBehavior) : "smooth");

/** Scroll offsets that bring each card to the left edge. */
const offsetsIn = (el: HTMLElement) => {
  const lefts = Array.from(el.querySelectorAll<HTMLElement>(".lp-panel")).map((p) => p.offsetLeft);
  return lefts.map((l) => l - lefts[0]);
};

/**
 * One product in focus at a time. Wide screens get a single stage; narrow
 * screens get a rail that swipes. `focus` asks for one product.
 */
const SolutionsAct = ({ focus }: { focus: { id: StartId } | null }) => {
  const { wide, portrait } = useScene();
  const actRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const tabsRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(0);
  const [mark, setMark] = useState<{ x: number; w: number } | null>(null);
  // While the rail glides to a chosen card, the choice stays marked.
  const chosen = useRef<number | null>(null);

  const read = useCallback(() => {
    const el = railRef.current;
    if (!el || wide) return;
    if (chosen.current !== null) {
      if (Math.abs(el.scrollLeft - chosen.current) < 2) chosen.current = null;
      return;
    }
    const list = offsetsIn(el);
    const max = el.scrollWidth - el.clientWidth;
    const index = el.scrollLeft >= max - 4 ? list.length - 1 : list.findIndex((o) => o >= el.scrollLeft - (list[1] ?? 0) / 2);
    setActive(clampIndex(index < 0 ? list.length - 1 : index));
  }, [wide]);

  const show = useCallback(
    (index: number, instant = false) => {
      const i = clampIndex(index);
      setActive(i);
      const el = railRef.current;
      if (wide || !el) return;
      const left = Math.min(offsetsIn(el)[i], el.scrollWidth - el.clientWidth);
      chosen.current = Math.abs(el.scrollLeft - left) < 2 ? null : left;
      el.scrollTo({ left, behavior: instant ? ("instant" as ScrollBehavior) : behavior() });
    },
    [wide],
  );

  useEffect(() => {
    const el = railRef.current;
    if (wide) return;
    const release = () => {
      chosen.current = null;
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach((e) => el.addEventListener(e, release, { passive: true }));
    el.addEventListener("scroll", read, { passive: true });
    return () => {
      events.forEach((e) => el.removeEventListener(e, release));
      el.removeEventListener("scroll", read);
    };
  }, [read, wide]);

  useEffect(() => {
    if (focus) show(STARTS.findIndex((s) => s.id === focus.id), true);
  }, [focus, show]);

  // The indicator under the chosen name, and on narrow screens the name kept in view.
  useEffect(() => {
    const tabs = tabsRef.current;
    const place = () => {
      const tab = tabs.children[active] as HTMLElement;
      const x = tab.offsetLeft;
      const w = tab.offsetWidth;
      setMark((prev) => (prev && prev.x === x && prev.w === w ? prev : { x, w }));
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(tabs);
    return () => ro.disconnect();
  }, [active]);

  useEffect(() => {
    const tabs = tabsRef.current;
    if (tabs.scrollWidth <= tabs.clientWidth) return;
    const tab = tabs.children[active] as HTMLElement;
    tabs.scrollTo({ left: tab.offsetLeft - (tabs.clientWidth - tab.offsetWidth) / 2, behavior: behavior() });
  }, [active]);

  // Screens waiting off stage load with the rest, so switching never shows an empty slot.
  useEffect(() => {
    if (near) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    io.observe(actRef.current);
    return () => io.disconnect();
  }, [near]);

  const onKey = (e: KeyboardEvent) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const i = clampIndex(active + dir);
    show(i);
    (tabsRef.current.children[i] as HTMLElement).focus({ preventScroll: true });
  };

  return (
    <section ref={actRef} id="solutions" className={`lp-inside ${wide ? "lp-inside--stage" : ""}`} data-sc-act="flow">
      <div className="lp-wrap lp-inside__head">
        <Headline className="lp-h2" lines="One place to grow as a trader." />
        <p className="lp-body" {...enter(160)}>
          Learn how markets work. Understand what's happening today. Explore opportunities, plan your risk and keep improving —
          with the right tools and support for each stage.
        </p>
      </div>

      <div {...enter(240)}>
        <div className="lp-wrap lp-inside__controls">
          <div ref={tabsRef} className="lp-tabs" role="group" aria-label="Choose a product" onKeyDown={onKey}>
            {STARTS.map((s, i) => (
              <button key={s.id} type="button" aria-pressed={active === i} aria-controls="solutions-rail" onClick={() => show(i)}>
                {s.name}
              </button>
            ))}
            {mark && <span className="lp-tabs__mark" aria-hidden="true" style={{ transform: `translateX(${mark.x}px) scaleX(${mark.w / 100})` }} />}
          </div>
          <div className="lp-arrows">
            <button type="button" aria-label="Previous product" aria-controls="solutions-rail" disabled={active === 0} onClick={() => show(active - 1)}>
              <ArrowLeft aria-hidden="true" size={20} />
            </button>
            <button
              type="button"
              aria-label="Next product"
              aria-controls="solutions-rail"
              disabled={active === STARTS.length - 1}
              onClick={() => show(active + 1)}
            >
              <ArrowRight aria-hidden="true" size={20} />
            </button>
          </div>
        </div>

        <div className={wide ? "lp-wrap" : undefined}>
          <div
            ref={railRef}
            id="solutions-rail"
            className="lp-inside__scroller"
            role="region"
            aria-label="SavannaFX products"
            tabIndex={wide ? undefined : 0}
          >
            {wide && (
              <ShieldContour
                className="lp-inside__rings"
                centerX={0.68}
                centerY={0.55}
                innerSize={260}
                spacing={70}
                strokeWidth={1.25}
                opacityRange={[0.5, 0.08]}
              />
            )}
            <div className="lp-rail">
              {STARTS.map((s, i) => (
                <article
                  key={s.id}
                  className="lp-panel"
                  data-place={i === active ? "on" : i < active ? "before" : "after"}
                  aria-hidden={wide && i !== active ? true : undefined}
                >
                  <div className="lp-panel__shot">
                    <div data-sc-tilt={wide ? "3" : undefined}>
                      <ProductSlot id={s.id} compact={portrait} eager={near} />
                    </div>
                  </div>
                  <div className="lp-panel__body">
                    <p className="lp-panel__name">{wide ? s.verb : s.name}</p>
                    <h3>{s.headline}</h3>
                    <p className="lp-panel__text">{s.text}</p>
                    <Link to={s.page} className="lp-panel__cta" tabIndex={wide && i !== active ? -1 : undefined}>
                      {s.cta}
                      <ArrowRight aria-hidden="true" size={18} />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="lp-wrap">
        <article className="lp-tools" {...enter(80)}>
          <div className="lp-tools__head">
            <p className="lp-panel__name">{tools.name}</p>
            <h3>{tools.headline}</h3>
          </div>
          <p className="lp-panel__text">{tools.text}</p>
          <JumpLink to="risk" className="lp-textaction">
            <span>{tools.cta}</span>
            <ArrowRight aria-hidden="true" size={18} />
          </JumpLink>
        </article>
      </div>
    </section>
  );
};

export default SolutionsAct;
