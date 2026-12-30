import { useEffect, useRef, useState } from "react";
import ShieldContour from "@/components/brand/ShieldContour";
import { buildField, drawField, PHASES, seriesPath, type Field } from "./pace-geometry";
import { isJumping, pinnedProgress, reportState, smoothstep, type SceneMode } from "./scroll";

const LABEL = "Illustrative sample. Not real market data.";
const BODY = "SavannaFX teaches traders to navigate market uncertainty with knowledge, preparation and self-control.";
const NOTES = {
  fast: "Speed makes everything look urgent.",
  line: "Look at the whole range before any single move.",
  terrain: "Step back and the swings become a landscape.",
  shield: "This is the pace to decide at.",
};
type NoteKey = keyof typeof NOTES;

const REST_MS = 700;
const noteFor = (p: number): NoteKey => (p < 0.3 ? "line" : p < 0.6 ? "terrain" : "shield");

const LiveMethod = ({ compact }: { compact: boolean }) => {
  const actRef = useRef<HTMLElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backdropRef = useRef<HTMLImageElement>(null);
  const [note, setNote] = useState<{ key: NoteKey; shown: boolean }>({ key: "line", shown: false });

  useEffect(() => {
    const act = actRef.current;
    const box = boxRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let field: Field | null = null;
    let frame = 0;
    let restTimer = 0;
    let last = performance.now();
    let lastY = window.scrollY;
    let speed = 0;
    let d = 0;
    let phase = 0;
    let visible = false;
    let shown: NoteKey | null = null;

    const show = (key: NoteKey | null) => {
      if (key === shown) return;
      shown = key;
      setNote((prev) => ({ key: key ?? prev.key, shown: key !== null }));
    };

    const scheduleRest = () => {
      clearTimeout(restTimer);
      restTimer = window.setTimeout(() => {
        if (visible) show(noteFor(pinnedProgress(act)));
      }, REST_MS);
    };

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

      if (d > 0.5) show("fast");
      else if (shown === "fast" && d < 0.3) show(null);

      const p = pinnedProgress(act);
      if (field) drawField(ctx, field, p, d, phase);

      const terrain = smoothstep(PHASES.terrain[0], PHASES.terrain[1], p) * (1 - smoothstep(PHASES.shield[0], PHASES.shield[1], p));
      backdropRef.current.style.opacity = (0.22 + terrain * 0.6).toFixed(3);

      const held = p >= PHASES.shield[1] && p <= PHASES.release;
      reportState(act, visible, `pace-${(held ? PHASES.shield[1] : p).toFixed(2)}`, held);

      if (visible && (d > 0 || speed > 0)) frame = requestAnimationFrame(tick);
    };

    const wake = () => {
      if (frame) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    };

    const onScroll = () => {
      if (!visible) return;
      if (shown !== "fast") show(null);
      scheduleRest();
      wake();
    };

    const resize = () => {
      const width = box.clientWidth;
      const height = box.clientHeight;
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      field = buildField({ width, height, rings: compact ? 10 : 15, compact });
      drawField(ctx, field, pinnedProgress(act), d, phase);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(box);
    resize();

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      lastY = window.scrollY;
      if (visible) {
        scheduleRest();
        wake();
      } else {
        cancelAnimationFrame(frame);
        frame = 0;
        clearTimeout(restTimer);
        d = speed = 0;
        show(null);
        reportState(act, false, "");
      }
    });
    io.observe(act);
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      ro.disconnect();
      io.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(restTimer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [compact]);

  return (
    <section ref={actRef} id="method" className="lp-method" data-sc-act="pin" data-sc-span={3} data-jump-at={0.78}>
      <div className="lp-method__stage" data-sc-stage="">
        <div className="lp-method__field">
          <img ref={backdropRef} className="lp-method__backdrop" src="/scenes/terrain.webp" alt="" loading="lazy" />
          <div ref={boxRef} className="lp-method__canvas">
            <canvas ref={canvasRef} aria-hidden="true" />
          </div>
          <p className="lp-method__label">{LABEL}</p>
          <p className="lp-method__note" data-shown={note.shown} data-note={note.key} aria-hidden="true">
            {NOTES[note.key]}
          </p>
        </div>
        <div className="lp-method__panel">
          <p className="lp-h2 lp-method__greet" data-sc-cue="0 0.22 0 0.3">
            Markets move.
          </p>
          <h2 className="lp-h2 lp-method__title">
            <span data-sc-cue="0.22 1 0.12 0">Read the terrain.</span>{" "}
            <span data-sc-cue="0.46 1 0.18 0">Master your response.</span>
          </h2>
          <p className="lp-body lp-method__body" data-sc-cue="0.62 1 0.25 0">
            {BODY}
          </p>
          <p className="sr-only">
            {NOTES.line} {NOTES.terrain} {NOTES.shield}
          </p>
        </div>
      </div>
    </section>
  );
};

const StillMethod = () => (
  <section id="method" className="lp-method lp-method--still" data-sc-act="flow">
    <div className="lp-wrap lp-method__still">
      <div>
        <p className="lp-lede text-primary">Markets move.</p>
        <h2 className="lp-h2 lp-method__title mt-4"><span>Read the terrain.</span> <span>Master your response.</span></h2>
        <p className="lp-body mt-6">{BODY}</p>
        <figure className="lp-method__sample">
          <svg viewBox="0 0 400 120" aria-hidden="true" preserveAspectRatio="none">
            <path d={seriesPath(400, 120)} fill="none" stroke="currentColor" strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
          <figcaption>
            <span className="block text-foreground-secondary">{NOTES.line}</span>
            {LABEL}
          </figcaption>
        </figure>
      </div>
      <div>
        <div className="lp-method__stillfield">
          <img className="lp-method__backdrop" src="/scenes/terrain.webp" alt="" loading="lazy" />
          <ShieldContour className="absolute inset-0" innerSize={130} rings={14} strokeWidth={1.25} opacityRange={[0.95, 0.4]} />
        </div>
        <p className="lp-method__stillnote">{NOTES.shield}</p>
      </div>
    </div>
  </section>
);

const MethodAct = ({ mode }: { mode: SceneMode }) => (mode.motion ? <LiveMethod compact={mode.portrait} /> : <StillMethod />);

export default MethodAct;
