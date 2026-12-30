import { useEffect, useRef } from "react";
import ShieldContour from "@/components/brand/ShieldContour";
import { buildField, drawField, PHASES, seriesPath, type Field } from "./pace-geometry";
import { isJumping, pinnedProgress, reportState, smoothstep, type SceneMode } from "./scroll";

const STATES = [
  { title: "Markets move.", caption: "Prices change. No one can predict every move.", cue: "0 0.24 0 0.25" },
  { title: "Understand the market.", caption: "See what is behind the price movement.", cue: "0.24 0.54 0.2 0.2" },
];
const BODY = "You cannot control what the market does. You can learn to understand it, plan your risk and make informed decisions.";

const LiveMethod = ({ compact }: { compact: boolean }) => {
  const actRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backdropRef = useRef<HTMLImageElement>(null);

  useEffect(() => {
    const act = actRef.current;
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let field: Field | null = null;
    let frame = 0;
    let last = performance.now();
    let lastY = window.scrollY;
    let speed = 0;
    let d = 0;
    let phase = 0;
    let visible = false;
    let p = pinnedProgress(act);
    let drawnP = -1;
    let drawnD = -1;

    const [lo, hi] = compact ? [0.6, 2.4] : [0.4, 1.8];

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.1);
      last = now;
      const y = window.scrollY;
      let moved = Math.abs(y - lastY) / window.innerHeight;
      lastY = y;
      if (moved > 1.5 || isJumping()) {
        moved = 0;
        speed = 0;
      }
      // Wheel steps arrive in bursts, so speed is smoothed before it drives anything.
      speed += (moved / dt - speed) * (1 - Math.exp(-dt / 0.12));
      const target = smoothstep(lo, hi, speed);
      d += (target - d) * (1 - Math.exp(-dt / (target > d ? 0.12 : 0.45)));
      if (d < 0.003 && target === 0) d = 0;
      if (speed < 0.01) speed = 0;
      phase += dt * 5;

      const goal = pinnedProgress(act);
      p = isJumping() || Math.abs(goal - p) < 0.0008 ? goal : p + (goal - p) * (1 - Math.exp(-dt / 0.08));
      // Skip redrawing a frame that has not changed.
      if (field && (p !== drawnP || d !== drawnD || d > 0.002)) {
        drawField(ctx, field, p, d, phase);
        drawnP = p;
        drawnD = d;
      }

      const terrain = smoothstep(PHASES.terrain[0], PHASES.terrain[1], p) * (1 - smoothstep(PHASES.shield[0], PHASES.shield[1], p));
      backdropRef.current.style.opacity = (0.22 + terrain * 0.6).toFixed(3);

      const held = p >= PHASES.shield[1] && p <= PHASES.release;
      reportState(act, visible, `pace-${(held ? PHASES.shield[1] : p).toFixed(2)}`, held);

      if (visible && (d > 0 || speed > 0 || p !== goal)) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (!visible) return;
      wake();
    };

    const resize = () => {
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (!width || !height) return;
      if (field && field.layout.width === width && field.layout.height === height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      field = buildField({ width, height, rings: compact ? 10 : 15, compact });
      p = pinnedProgress(act);
      drawField(ctx, field, p, d, phase);
      drawnP = p;
      drawnD = d;
    };

    // The field is built shortly before the visitor reaches it.
    const ro = new ResizeObserver(resize);
    const near = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        near.disconnect();
        resize();
        ro.observe(box);
      },
      { rootMargin: "150% 0px" },
    );
    near.observe(act);

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      lastY = window.scrollY;
      p = pinnedProgress(act);
      if (visible) {
        if (!field) resize();
        wake();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        d = speed = 0;
        reportState(act, false, "");
      }
    });
    io.observe(act);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      near.disconnect();
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
    };
  }, [compact]);

  return (
    <section ref={actRef} id="method" className="lp-method" data-sc-act="pin" data-sc-span={compact ? 2.2 : 2.6} data-jump-at={0.78}>
      <div className="lp-method__stage" data-sc-stage="">
        <div className="lp-method__field">
          <img ref={backdropRef} className="lp-method__backdrop" src="/scenes/terrain.webp" alt="" loading="lazy" decoding="async" />
          <div ref={boxRef} className="lp-method__canvas">
            <canvas ref={canvasRef} aria-hidden="true" />
          </div>
        </div>
        <div className="lp-method__panel">
          {STATES.map((s) => (
            <div key={s.title} className="lp-method__state" data-sc-cue={s.cue}>
              <h2 className="lp-h2 lp-method__title">{s.title}</h2>
              <p className="lp-method__caption">{s.caption}</p>
            </div>
          ))}
          <div className="lp-method__state">
            <h2 className="lp-h2 lp-method__title">
              <span data-sc-cue="0.54 1 0.13 0">Read the terrain.</span>{" "}
              <span data-sc-cue="0.6 1 0.15 0">Master your response.</span>
            </h2>
            <p className="lp-body lp-method__body" data-sc-cue="0.66 1 0.2 0">
              {BODY}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

const StillMethod = () => (
  <section id="method" className="lp-method lp-method--still" data-sc-act="flow">
    <div className="lp-wrap lp-method__still">
      <div>
        <dl className="lp-method__steps">
          {STATES.map((s) => (
            <div key={s.title}>
              <dt>{s.title}</dt>
              <dd>{s.caption}</dd>
            </div>
          ))}
        </dl>
        <h2 className="lp-h2 lp-method__title mt-10"><span>Read the terrain.</span> <span>Master your response.</span></h2>
        <p className="lp-body mt-6">{BODY}</p>
      </div>
      <figure>
        <div className="lp-method__stillfield">
          <img className="lp-method__backdrop" src="/scenes/terrain.webp" alt="" loading="lazy" decoding="async" />
          <ShieldContour className="absolute inset-0" innerSize={130} rings={14} strokeWidth={1.25} opacityRange={[0.95, 0.4]} />
          <svg className="lp-method__sample" viewBox="0 0 400 120" aria-hidden="true" preserveAspectRatio="none">
            <path d={seriesPath(400, 120)} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </figure>
    </div>
  </section>
);

const MethodAct = ({ mode }: { mode: SceneMode }) => (mode.motion ? <LiveMethod compact={mode.portrait} /> : <StillMethod />);

export default MethodAct;
