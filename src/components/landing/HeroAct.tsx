import { useEffect, useRef, useState, type RefObject } from "react";
import { SHIELD_BOX } from "@shared/brand/patterns";
import ShieldContour from "@/components/brand/ShieldContour";
import { useElementSize } from "@/components/brand/use-element-size";
import scenes from "./hero-scene.json";
import { BROKERS_PATH } from "./content";
import { enter, addTrack, easeOut } from "./motion";
import { clamp01, HIGH_PRIORITY, lerp, reportState, smoothstep, type SceneMode } from "./scroll";
import { scrollVar } from "./scroll-vars";
import { Headline, PrimaryAction, TextAction } from "./ui";

interface Layer {
  id: string;
  src: string;
  x: number;
  y: number;
  w: number;
  h?: number;
  from: number[];
  to: number[];
  rings?: number;
  stroke?: number;
  falloff?: number;
  artboard?: number;
}

interface Scene {
  stage: number[];
  origin: number[];
  anchorY: number;
  floor: number;
  scrim: string;
  compact?: { below: number; shiftY: number };
  layers: Layer[];
}

const asset = (file: string) => `/scenes/${file}`;

/** The poster shares bandwidth with the planes, so it loads only when they are slow or fail. */
const POSTER_DELAY = 1200;

/** Fits the master's ring spacing inside a square of `size`. */
const HeroContours = ({ layer, size }: { layer: Layer; size: number }) => {
  const outer = 0.8 + 0.3 * (layer.rings - 1);
  const inner = ((size * 0.98) / (SHIELD_BOX.height * outer)) * 0.8 * SHIELD_BOX.width;
  return (
    <ShieldContour
      width={size}
      height={size}
      rings={layer.rings}
      innerSize={inner}
      spacing={inner * 0.375}
      strokeWidth={(layer.stroke * size) / layer.artboard}
      opacityRange={[1, layer.falloff]}
    />
  );
};

/** How far each plane follows the pointer, in px. Nearer planes move further. */
const DEPTH: Record<string, number> = { sky: 3, far: 6, contours: 12, mist: 14, mid: 16, fore: 26 };

/** The layered savanna. Other pages reuse it behind their own opening. */
export const HeroScene = ({ actRef, portrait, motion }: { actRef: RefObject<HTMLElement>; portrait: boolean; motion: boolean }) => {
  const scene: Scene = portrait ? scenes.portrait : scenes.desktop;
  const [frameRef, { width: vw, height: vh }] = useElementSize<HTMLDivElement>();
  const stageRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);
  const [poster, setPoster] = useState(false);
  const arrived = useRef(false);

  const [sw, sh] = scene.stage;
  const k = Math.max(vw / sw, vh / sh);
  const W = sw * k;
  const H = sh * k;
  const compact = scene.compact && vh / vw < scene.compact.below ? scene.compact.shiftY : 0;
  const sized = vw > 0;

  useEffect(() => {
    if (!sized) return;
    let cancelled = false;
    const images = Array.from(stageRef.current.querySelectorAll("img"));
    const timer = setTimeout(() => setPoster(true), POSTER_DELAY);
    Promise.all(images.map((img) => img.decode())).then(
      () => {
        clearTimeout(timer);
        if (!cancelled) setLive(true);
      },
      () => {
        if (cancelled) return;
        setLive(false);
        setPoster(true);
      },
    );
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [sized]);

  useEffect(() => {
    const act = actRef.current;
    if (!act || !sized || !live) return;
    const planes = Array.from(stageRef.current.children) as HTMLElement[];
    const held = act.hasAttribute("data-held");
    let scroll = 0;
    let intro = motion && !arrived.current ? 0 : 1;
    let px = 0;
    let py = 0;
    let tx = 0;
    let ty = 0;
    let frame = 0;
    let last = 0;

    const draw = () => {
      // The held hero spends most of its travel before the next section arrives,
      // and carries the planes a little past their usual end.
      const p = !motion ? 0.5 : held ? 0.2 + (1 - Math.pow(1 - scroll, 1.5)) * 1.2 : 0.2 + scroll * 0.8;
      scene.layers.forEach((l, i) => {
        const [y, s, o] = l.from.map((v, j) => lerp(v, l.to[j], p));
        const depth = DEPTH[l.id] ?? 0;
        // On arrival each plane settles from a little lower and closer.
        const settle = 1 - easeOut(intro * 1.25 - i * 0.05);
        const dx = -px * depth;
        const dy = (y / 100) * H - py * depth * 0.5 + settle * depth * 2.2;
        planes[i].style.transform = `translate3d(${dx.toFixed(2)}px, ${dy.toFixed(2)}px, 0) scale(${(s + settle * 0.05).toFixed(4)})`;
        planes[i].style.opacity = (l.id === "contours" ? o * (1 - settle) : o).toFixed(3);
      });
    };

    if (!motion) {
      draw();
      return;
    }

    const tick = (now: number) => {
      frame = 0;
      const dt = Math.min(Math.max((now - last) / 1000, 0.001), 0.1);
      last = now;
      intro = Math.min(1, intro + dt / 2.2);
      if (intro === 1) arrived.current = true;
      const ease = 1 - Math.exp(-dt / 0.35);
      px += (tx - px) * ease;
      py += (ty - py) * ease;
      draw();
      if (intro < 1 || Math.abs(tx - px) > 0.002 || Math.abs(ty - py) > 0.002) frame = requestAnimationFrame(tick);
    };
    const wake = () => {
      if (frame) return;
      last = performance.now() - 16;
      frame = requestAnimationFrame(tick);
    };
    const onPointer = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || scroll >= 1) return;
      tx = clamp01(e.clientX / window.innerWidth) * 2 - 1;
      ty = clamp01(e.clientY / window.innerHeight) * 2 - 1;
      wake();
    };

    // A held hero plays on its own for a while, then the next section covers it.
    const probe = held ? (act.nextElementSibling as HTMLElement) : act;
    const layout = () => {
      // A hero taller than the screen holds once its lower edge is in view.
      if (held) act.style.top = `${Math.min(0, window.innerHeight - act.offsetHeight)}px`;
    };
    layout();
    const vars = held ? [scrollVar(act, "--t"), scrollVar(act, "--cover"), scrollVar(act, "--leave")] : [];
    const stop = addTrack(probe, held ? "lead" : "exit", (t, visible, rect) => {
      scroll = t;
      draw();
      if (held) {
        const start = Math.max(rect.top + window.scrollY, 1);
        const hold = clamp01((start - window.innerHeight) / start);
        const cover = clamp01((t - hold) / Math.max(1 - hold, 0.01));
        const leave = smoothstep(hold * 0.7, hold + (1 - hold) * 0.45, t);
        vars[0].set(t);
        vars[1].set(cover);
        vars[2].set(leave);
        act.toggleAttribute("data-left", leave > 0.6);
        act.toggleAttribute("data-covered", t >= 1);
      }
      reportState(act, held ? t < 1 : visible, `hero-${t.toFixed(2)}`);
    });
    if (held) window.addEventListener("resize", layout);
    if (intro < 1) wake();
    window.addEventListener("pointermove", onPointer, { passive: true });
    return () => {
      stop();
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("resize", layout);
      act.removeAttribute("data-covered");
      act.removeAttribute("data-left");
      vars.forEach((v) => v.clear());
      act.style.removeProperty("top");
      reportState(act, false, "");
    };
  }, [actRef, scene, H, motion, sized, live]);

  return (
    <div ref={frameRef} className="lp-hero__scene" aria-hidden="true">
      {sized && (
        <div className="lp-hero__frame" style={{ left: (vw - W) / 2, top: (vh - H) * scene.anchorY, width: W, height: H }}>
          {!live && poster && (
            <img
              className="lp-hero__poster"
              src={asset(portrait ? "hero-poster-portrait.webp" : "hero-poster.webp")}
              alt=""
            />
          )}
          <div ref={stageRef} className="lp-hero__planes" style={{ visibility: live ? "visible" : "hidden" }}>
            {scene.layers.map((l) => {
              const x = (l.x / 100) * W;
              const y = ((l.y + (l.id === "sky" ? 0 : compact)) / 100) * H;
              const w = (l.w / 100) * W;
              const style = {
                left: x,
                top: y,
                width: w,
                height: l.h ? (l.h / 100) * H : l.rings ? w : undefined,
                transformOrigin: `${(scene.origin[0] / 100) * W - x}px ${(scene.origin[1] / 100) * H - y}px`,
              };
              return l.rings ? (
                <div key={l.id} className="lp-hero__plane" style={style}>
                  <HeroContours layer={l} size={w} />
                </div>
              ) : (
                <img key={l.id} className="lp-hero__plane" src={asset(l.src)} alt="" style={style} {...HIGH_PRIORITY} />
              );
            })}
          </div>
        </div>
      )}
      {live && <div className="lp-hero__floor" style={{ height: `${scene.floor}%` }} />}
      <div className="lp-hero__scrim" style={{ background: scene.scrim }} />
    </div>
  );
};

const HeroAct = ({ mode }: { mode: SceneMode }) => {
  const ref = useRef<HTMLElement>(null);
  const held = mode.motion;
  return (
    <section
      ref={ref}
      id="begin"
      className={`lp-hero ${mode.portrait ? "lp-hero--portrait" : ""}`}
      data-sc-act="flow"
      data-held={held ? "" : undefined}
      onFocus={(e) => {
        if (held && window.scrollY > 40 && e.target.matches(":focus-visible")) window.scrollTo({ top: 0, behavior: "instant" as ScrollBehavior });
      }}
    >
      <div className="lp-hero__stage">
        <HeroScene key={String(mode.portrait)} actRef={ref} portrait={mode.portrait} motion={mode.motion} />
        <div className="lp-hero__veil" />
        <div className="lp-hero__copy">
          <Headline as="h1" className="type-hero lp-hero__title" lines={["Become a", "better trader."]} delay={100} />
          <p className="lp-hero__sub" {...enter(380)}>
            {mode.portrait
              ? "Forex education, market analysis, trading signals, risk tools and mentorship. One place to grow as a trader."
              : "Learn forex, understand the markets, explore trade ideas and plan your risk. SavannaFX brings courses, market analysis, signals, trading tools and mentorship together in one place."}
          </p>
          <div className="lp-actions" {...enter(500)}>
            <PrimaryAction to="#solutions" magnet>
              Explore our solutions
            </PrimaryAction>
            <TextAction to={BROKERS_PATH}>For brokers — Partner with us</TextAction>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroAct;
