import { useEffect, useRef, useState, type RefObject } from "react";
import { SHIELD_BOX } from "@shared/brand/patterns";
import ShieldContour from "@/components/brand/ShieldContour";
import { useElementSize } from "@/components/brand/use-element-size";
import scenes from "./hero-scene.json";
import { BROKERS_PATH } from "./content";
import { clamp01, lerp, onScrollFrame, reportState, type SceneMode } from "./scroll";
import { PrimaryAction, TextAction } from "./ui";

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

const HeroScene = ({ actRef, portrait, motion }: { actRef: RefObject<HTMLElement>; portrait: boolean; motion: boolean }) => {
  const scene: Scene = portrait ? scenes.portrait : scenes.desktop;
  const [frameRef, { width: vw, height: vh }] = useElementSize<HTMLDivElement>();
  const stageRef = useRef<HTMLDivElement>(null);
  const [live, setLive] = useState(false);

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
    Promise.all(images.map((img) => img.decode())).then(
      () => !cancelled && setLive(true),
      () => !cancelled && setLive(false),
    );
    return () => {
      cancelled = true;
    };
  }, [sized]);

  useEffect(() => {
    const act = actRef.current;
    if (!act || !sized) return;
    const planes = Array.from(stageRef.current.children) as HTMLElement[];
    const draw = (p: number) => {
      scene.layers.forEach((l, i) => {
        const [ty, s, o] = l.from.map((v, j) => lerp(v, l.to[j], p));
        planes[i].style.transform = `translate3d(0, ${((ty / 100) * H).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
        planes[i].style.opacity = o.toFixed(3);
      });
    };
    if (!motion) {
      draw(0.5);
      return;
    }
    return onScrollFrame(act, (visible) => {
      // The planes drift as the hero scrolls away. The page itself never locks here.
      const r = act.getBoundingClientRect();
      const p = clamp01(-r.top / Math.max(r.height, 1));
      draw(0.2 + p * 0.8);
      reportState(act, visible, `hero-${p.toFixed(2)}`);
    });
  }, [actRef, scene, H, motion, sized]);

  return (
    <div ref={frameRef} className="lp-hero__scene" aria-hidden="true">
      {sized && (
        <div className="lp-hero__frame" style={{ left: (vw - W) / 2, top: (vh - H) * scene.anchorY, width: W, height: H }}>
          {!live && (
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
                <img key={l.id} className="lp-hero__plane" src={asset(l.src)} alt="" style={style} />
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
  return (
    <section ref={ref} id="begin" className={`lp-hero ${mode.portrait ? "lp-hero--portrait" : ""}`} data-sc-act="flow">
      <div className="lp-hero__stage">
        <HeroScene key={String(mode.portrait)} actRef={ref} portrait={mode.portrait} motion={mode.motion} />
        <div className="lp-hero__copy">
          <h1 className="type-hero lp-hero__title">
            Become a <br />
            better trader.
          </h1>
          <p className="lp-hero__sub">
            {mode.portrait
              ? "Forex education, market analysis, trading signals, risk tools and mentorship. One place to grow as a trader."
              : "Learn forex, understand the markets, explore trade ideas and plan your risk. SavannaFX brings courses, market analysis, signals, trading tools and mentorship together in one place."}
          </p>
          <div className="lp-actions">
            <PrimaryAction to="#solutions">Explore our solutions</PrimaryAction>
            <TextAction to={BROKERS_PATH}>For brokers — Partner with us</TextAction>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroAct;
