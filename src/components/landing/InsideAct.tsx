import { useEffect, useRef, useState, type FocusEvent } from "react";
import { Check } from "lucide-react";
import ShieldContour from "@/components/brand/ShieldContour";
import RiskNote from "@/components/common/RiskNote";
import { STARTS, type StartId } from "./content";
import { HAS_PRODUCT_SCREENS, PRODUCT_SCREENS } from "./product-screens";
import { clamp01, type SceneMode } from "./scroll";

const SLOTS: Record<StartId, [number, number]> = {
  courses: [0.5, 0.62],
  analysis: [0.78, 0.5],
  signals: [0.25, 0.7],
  mentorship: [0.5, 1],
  events: [0.85, 0.95],
};

const ProductSlot = ({ id, compact, eager }: { id: StartId; compact: boolean; eager: boolean }) => {
  const screen = PRODUCT_SCREENS[id];
  const image = screen && ((compact && screen.compact) || screen.wide);
  const [x, y] = SLOTS[id];
  return (
    <div
      className="lp-slot"
      data-product-slot={id}
      data-filled={screen ? "true" : "false"}
      data-shape={image && image === screen.compact ? "compact" : "wide"}
    >
      {image ? (
        <img
          src={image.src}
          alt={image.alt ?? screen.alt}
          width={image.width}
          height={image.height}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          style={{ objectPosition: image.position ?? "top left" }}
        />
      ) : (
        <ShieldContour className="absolute inset-0" centerX={x} centerY={y} innerSize={120} spacing={44} strokeWidth={1.25} opacityRange={[0.75, 0.2]} />
      )}
    </div>
  );
};

const InsideAct = ({ mode, value, onChange }: { mode: SceneMode; value: StartId | null; onChange: (id: StartId) => void }) => {
  const actRef = useRef<HTMLElement>(null);
  const railRef = useRef<HTMLDivElement>(null);
  const pan = mode.motion && mode.wide;
  const [near, setNear] = useState(false);

  // Panels waiting off to the side load with the rest, so a fast pan never shows an empty slot.
  useEffect(() => {
    if (near) return;
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) setNear(true);
    }, { rootMargin: "100% 0px" });
    io.observe(actRef.current);
    return () => io.disconnect();
  }, [near]);

  // Keyboard focus on an off-screen panel moves the page to where that panel is in view.
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    if (!pan || !e.target.matches(":focus-visible")) return;
    const act = actRef.current;
    const rail = railRef.current;
    const panel = e.target.closest<HTMLElement>(".lp-panel");
    const overflow = rail.scrollWidth - window.innerWidth;
    if (!panel || overflow <= 0) return;
    const r = panel.getBoundingClientRect();
    if (r.left >= 0 && r.right <= window.innerWidth) return;
    const p = clamp01((panel.offsetLeft + panel.offsetWidth / 2 - window.innerWidth / 2) / overflow);
    const top = act.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({ top: top + p * (act.offsetHeight - window.innerHeight), behavior: "instant" as ScrollBehavior });
  };

  const heading = (
    <div className="lp-inside__head">
      <h2 className="lp-h2">Where will you begin?</h2>
      <p className="lp-body">
        Choose one place to start. You can reach the rest later.
        {HAS_PRODUCT_SCREENS && <span className="lp-inside__sample">Screens show sample content.</span>}
      </p>
    </div>
  );

  return (
    <section
      ref={actRef}
      id="inside"
      className={`lp-inside ${pan ? "lp-inside--pan" : ""}`}
      data-sc-act={pan ? "pan" : "flow"}
      data-sc-span={pan ? 2.4 : undefined}
      onFocus={onFocus}
    >
      <div className="lp-inside__stage" data-sc-stage={pan ? "" : undefined}>
        <div className="lp-wrap">{heading}</div>
        <div className="lp-inside__scroller" {...(pan ? {} : { role: "region", "aria-label": "Places to begin", tabIndex: 0 })}>
          <div ref={railRef} className="lp-rail" data-sc-pan={pan ? "0" : undefined}>
            {STARTS.map((s) => {
              const chosen = value === s.id;
              return (
                <article key={s.id} className="lp-panel" data-chosen={chosen}>
                  <ProductSlot id={s.id} compact={!mode.wide} eager={near} />
                  <div className="lp-panel__body">
                    <h3>{s.name}</h3>
                    <p className="lp-panel__text">{s.text}</p>
                    <div className="lp-panel__foot">
                      <span className="lp-panel__access">{s.access}</span>
                      <button
                        type="button"
                        className="lp-toggle"
                        aria-pressed={chosen}
                        aria-label={`${chosen ? "Your start" : "Begin here"}: ${s.name}`}
                        onClick={() => onChange(s.id)}
                      >
                        {chosen && <Check aria-hidden="true" size={16} strokeWidth={2.5} />}
                        {chosen ? "Your start" : "Begin here"}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
            <div className="lp-inside__end">
              <RiskNote variant="inline" title={null} className="lp-inside__note">
                Signals and analysis are for education. No outcome is guaranteed.
              </RiskNote>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default InsideAct;
