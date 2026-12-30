import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, ArrowRight, Calculator } from "lucide-react";
import { prefersReducedMotion } from "@/vendor/scrollcraft";
import { offering, SAMPLE_NOTE, STARTS, type StartId } from "./content";
import { HAS_PRODUCT_SCREENS } from "./product-screens";
import { ProductSlot } from "./sections";
import { JumpLink } from "./ui";

const tools = offering("tools");

const behavior = (): ScrollBehavior => (prefersReducedMotion() ? ("instant" as ScrollBehavior) : "smooth");

/** Scroll offsets that bring each card to the left edge. */
const offsetsIn = (el: HTMLElement) => {
  const lefts = Array.from(el.querySelectorAll<HTMLElement>(".lp-panel")).map((p) => p.offsetLeft);
  return lefts.map((l) => l - lefts[0]);
};

/** `focus` asks the carousel to bring one product into view. */
const SolutionsAct = ({ compact, focus }: { compact: boolean; focus: { id: StartId } | null }) => {
  const actRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [view, setView] = useState({ active: 0, atStart: true, atEnd: false });
  // The last cards cannot reach the left edge, so a chosen one stays marked until the visitor scrolls again.
  const chosen = useRef<{ index: number; left: number } | null>(null);


  const read = useCallback(() => {
    const el = scrollerRef.current;
    const max = el.scrollWidth - el.clientWidth;
    const list = offsetsIn(el);
    const half = (list[1] ?? 0) / 2;
    const atEnd = el.scrollLeft >= max - 4;
    let active = list.findIndex((o) => o >= el.scrollLeft - half);
    if (active < 0 || atEnd) active = list.length - 1;
    if (chosen.current) active = chosen.current.index;
    const next = { active, atStart: el.scrollLeft <= 4, atEnd };
    setView((v) => (v.active === next.active && v.atStart === next.atStart && v.atEnd === next.atEnd ? v : next));
  }, []);

  const show = useCallback(
    (index: number, instant = false) => {
      const el = scrollerRef.current;
      const i = Math.max(0, Math.min(index, STARTS.length - 1));
      const left = Math.min(offsetsIn(el)[i], el.scrollWidth - el.clientWidth);
      chosen.current = { index: i, left };
      el.scrollTo({ left, behavior: instant ? ("instant" as ScrollBehavior) : behavior() });
      read();
    },
    [read],
  );

  useEffect(() => {
    const el = scrollerRef.current;
    const release = () => {
      chosen.current = null;
    };
    const events = ["wheel", "touchstart", "pointerdown", "keydown"];
    events.forEach((e) => el.addEventListener(e, release, { passive: true }));
    el.addEventListener("scroll", read, { passive: true });
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => {
      events.forEach((e) => el.removeEventListener(e, release));
      el.removeEventListener("scroll", read);
      ro.disconnect();
    };
  }, [read]);

  useEffect(() => {
    if (focus) show(STARTS.findIndex((s) => s.id === focus.id), true);
  }, [focus, show]);

  // Cards waiting off to the side load with the rest, so moving quickly never shows an empty slot.
  useEffect(() => {
    if (near) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "100% 0px" });
    io.observe(actRef.current);
    return () => io.disconnect();
  }, [near]);

  const step = (dir: 1 | -1) => {
    const el = scrollerRef.current;
    const offsets = offsetsIn(el);
    const index = dir > 0 ? offsets.findIndex((o) => o > el.scrollLeft + 8) : offsets.reduce((found, o, i) => (o < el.scrollLeft - 8 ? i : found), -1);
    show(index < 0 ? (dir > 0 ? offsets.length - 1 : 0) : index);
  };

  return (
    <section ref={actRef} id="solutions" className="lp-inside" data-sc-act="flow">
      <div className="lp-wrap lp-split lp-inside__head">
        <h2 className="lp-h2">One place to grow as a trader.</h2>
        <p className="lp-body">
          Learn how markets work. Understand what's happening today. Explore opportunities, plan your risk and keep improving —
          with the right tools and support for each stage.
        </p>
      </div>

      <div className="lp-wrap lp-inside__controls">
        <div className="lp-tabs" role="group" aria-label="Choose a product">
          {STARTS.map((s, i) => (
            <button key={s.id} type="button" aria-pressed={view.active === i} aria-controls="solutions-rail" onClick={() => show(i)}>
              {s.name}
            </button>
          ))}
        </div>
        <div className="lp-arrows">
          <button type="button" aria-label="Previous product" aria-controls="solutions-rail" disabled={view.atStart} onClick={() => step(-1)}>
            <ArrowLeft aria-hidden="true" size={20} />
          </button>
          <button type="button" aria-label="Next product" aria-controls="solutions-rail" disabled={view.atEnd} onClick={() => step(1)}>
            <ArrowRight aria-hidden="true" size={20} />
          </button>
        </div>
      </div>

      <div ref={scrollerRef} id="solutions-rail" className="lp-inside__scroller" role="region" aria-label="SavannaFX products" tabIndex={0}>
        <div className="lp-rail">
          {STARTS.map((s) => (
            <article key={s.id} className="lp-panel">
              <ProductSlot id={s.id} compact={compact} eager={near} />
              <div className="lp-panel__body">
                <p className="lp-panel__name">
                  {s.name} <span>{s.verb}</span>
                </p>
                <h3>{s.headline}</h3>
                <p className="lp-panel__text">{s.text}</p>
                <Link to={s.page} className="lp-panel__cta">
                  {s.cta}
                  <ArrowRight aria-hidden="true" size={18} />
                </Link>
              </div>
            </article>
          ))}
        </div>
      </div>

      <div className="lp-wrap">
        {HAS_PRODUCT_SCREENS && <p className="lp-small lp-inside__sample">{SAMPLE_NOTE}</p>}
        <article className="lp-tools">
          <Calculator aria-hidden="true" className="lp-tools__icon" size={32} strokeWidth={1.5} />
          <div>
            <p className="lp-panel__name">
              {tools.name} <span>{tools.verb}</span>
            </p>
            <h3>{tools.headline}</h3>
          </div>
          <p className="lp-panel__text">{tools.text}</p>
          <JumpLink to="risk" className="lp-panel__cta">
            {tools.cta}
            <ArrowRight aria-hidden="true" size={18} />
          </JumpLink>
        </article>
      </div>
    </section>
  );
};

export default SolutionsAct;
