import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import BrandLogo from "@/components/brand/BrandLogo";
import ShieldContour from "@/components/brand/ShieldContour";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { OFFERINGS, PHILOSOPHY, WHY, type Offering, type OfferingId } from "./content";
import { enter, easeOut, useScene, useTrack } from "./motion";
import { PRODUCT_SCREENS } from "./product-screens";
import { clamp01, lerp, reportState, smoothstep } from "./scroll";
import { scrollVar, type ScrollVar } from "./scroll-vars";
import { Headline } from "./ui";

/* Where each tile drifts in from: [x, y] as fractions of the field, rotation, and depth for the pointer. */
const DRIFT: [number, number, number, number][] = [
  [-0.14, 0.3, -10, 12],
  [-0.14, -0.12, 8, 18],
  [-0.08, -0.16, -7, 10],
  [0.1, -0.14, 9, 16],
  [0.14, -0.1, -8, 12],
  [0.14, 0.35, 10, 20],
];
/* Settled places on wide screens, in percent of the field: an arch over the shield. */
const ARCH = [
  [11, 58],
  [21.5, 29],
  [39.5, 15],
  [60.5, 15],
  [78.5, 29],
  [89, 58],
];

interface Geometry {
  w: number;
  h: number;
  threads: string[];
  hubY: number;
}

const centre = (el: HTMLElement, field: HTMLElement) => {
  let x = el.offsetWidth / 2;
  let y = el.offsetHeight / 2;
  for (let n: HTMLElement | null = el; n && n !== field; n = n.offsetParent as HTMLElement | null) {
    x += n.offsetLeft;
    y += n.offsetTop;
  }
  return { x, y };
};

const TileFace = ({ o }: { o: Offering }) => {
  const screen = o.id === "tools" ? null : PRODUCT_SCREENS[o.id];
  return (
    <>
      <span className="lp-tile__face" aria-hidden="true">
        {screen ? (
          <img src={screen.thumb ?? screen.wide.src} width={screen.wide.width} height={screen.wide.height} alt="" loading="lazy" decoding="async" />
        ) : (
          <span className="lp-tile__gauge">
            {[62, 28, 46].map((v, i) => (
              <i key={i} style={{ "--v": `${v}%` } as CSSProperties} />
            ))}
          </span>
        )}
      </span>
      <span className="lp-tile__name">
        {o.name}
        <small>{o.verb}</small>
      </span>
    </>
  );
};

/**
 * The signature move. Separate products drift in from the edges, gather around
 * the shield and connect to it as the visitor scrolls.
 */
export const WhyAct = ({ id, compact }: { id?: string; compact?: boolean }) => {
  const { motion, wide } = useScene();
  const { session } = useSupabaseSession();
  const actRef = useRef<HTMLElement>(null);
  const fieldRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLDivElement>(null);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [lit, setLit] = useState<OfferingId | null>(null);
  const progress = useRef(1);
  const pointer = useRef({ x: 0, y: 0 });
  const onScreen = useRef(false);
  // Measured once per layout, so drawing never reads layout.
  const parts = useRef<{ w: number; h: number; tiles: HTMLElement[]; threads: SVGPathElement[]; svg: SVGSVGElement | null; gather: ScrollVar } | null>(null);

  useLayoutEffect(() => {
    const field = fieldRef.current;
    const measure = () => {
      const hub = centre(hubRef.current, field);
      const w = field.offsetWidth;
      const h = field.offsetHeight;
      const threads = Array.from(field.querySelectorAll<HTMLElement>(".lp-tile")).map((tile) => {
        const c = centre(tile, field);
        if (wide) {
          const mx = (c.x + hub.x) / 2;
          return `M${c.x} ${c.y} Q${mx} ${lerp(c.y, hub.y, 0.85)} ${hub.x} ${hub.y}`;
        }
        const side = c.x < hub.x ? 1 : -1;
        const x = c.x + (side * tile.offsetWidth) / 2;
        return `M${x} ${c.y} H${hub.x - side * 14} Q${hub.x} ${c.y} ${hub.x} ${c.y - 14} V${hub.y}`;
      });
      if (parts.current) Object.assign(parts.current, { w, h });
      setGeo((prev) => (prev && prev.w === w && prev.h === h && prev.hubY === hub.y && prev.threads.join() === threads.join() ? prev : { w, h, threads, hubY: hub.y }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(field);
    return () => ro.disconnect();
  }, [wide]);

  const draw = useCallback(() => {
    const field = fieldRef.current;
    if (!field) return;
    const t = progress.current;
    const { x: px, y: py } = pointer.current;
    const spread = wide ? 1 : 0.45;
    const p = (parts.current ??= {
      w: field.offsetWidth,
      h: field.offsetHeight,
      tiles: Array.from(field.querySelectorAll<HTMLElement>(".lp-tile")),
      threads: [],
      svg: null,
      gather: scrollVar(field, "--gather"),
    });
    p.tiles.forEach((tile, i) => {
      const [dx, dy, rot, depth] = DRIFT[i];
      const away = 1 - smoothstep(i * 0.04, 0.7 + i * 0.03, t);
      const x = dx * away * p.w * spread - px * depth;
      const y = dy * away * p.h * spread - py * depth;
      tile.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${(rot * away).toFixed(2)}deg) scale(${lerp(1, 0.9, away).toFixed(3)})`;
      tile.style.opacity = clamp01(0.25 + (1 - away) * 1.5).toFixed(3);
      const thread = p.threads[i];
      if (thread) thread.style.strokeDashoffset = (1 - easeOut((t - 0.62 - i * 0.03) / 0.22)).toFixed(4);
    });
    const gather = easeOut((t - 0.3) / 0.7);
    p.gather.set(gather);
    p.svg?.toggleAttribute("data-rest", !onScreen.current || gather <= 0.9);
  }, [wide]);

  const onTrack = useCallback(
    (t: number, visible: boolean) => {
      progress.current = t;
      onScreen.current = visible;
      draw();
      if (actRef.current) reportState(actRef.current, visible && t < 1, `gather-${t.toFixed(2)}`);
    },
    [draw],
  );
  // Settles by the time the section's top reaches the top of the screen.
  useTrack(actRef, "enter", onTrack, motion, wide ? 0.7 : 0.6, wide ? 0 : -0.15);

  useLayoutEffect(() => {
    const p = parts.current;
    if (!motion || !p) return;
    p.svg = fieldRef.current.querySelector<SVGSVGElement>(".lp-threads");
    p.threads = Array.from(fieldRef.current.querySelectorAll<SVGPathElement>(".lp-thread"));
    p.gather.refresh();
    draw();
  }, [geo, motion, draw]);

  useEffect(() => {
    const field = fieldRef.current;
    if (!motion || !wide) return;
    let frame = 0;
    let tx = 0;
    let ty = 0;
    const tick = () => {
      const p = pointer.current;
      p.x += (tx - p.x) * 0.08;
      p.y += (ty - p.y) * 0.08;
      draw();
      frame = Math.abs(tx - p.x) + Math.abs(ty - p.y) > 0.004 ? requestAnimationFrame(tick) : 0;
    };
    const aim = (x: number, y: number) => {
      tx = x;
      ty = y;
      if (!frame) frame = requestAnimationFrame(tick);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const r = field.getBoundingClientRect();
      aim(((e.clientX - r.left) / r.width - 0.5) * 1.2, ((e.clientY - r.top) / r.height - 0.5) * 1.2);
    };
    const leave = () => aim(0, 0);
    field.addEventListener("pointermove", move);
    field.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      field.removeEventListener("pointermove", move);
      field.removeEventListener("pointerleave", leave);
    };
  }, [motion, wide, draw]);

  return (
    <section ref={actRef} id={id} className={`lp-why theme-light ${wide ? "lp-why--field" : ""}`} data-sc-act="flow">
      <div ref={fieldRef} className="lp-why__field" data-lit={lit ? "" : undefined}>
        {wide && (
          <ShieldContour
            className="lp-why__rings"
            background="light"
            centerY={geo ? geo.hubY / geo.h : 0.3}
            innerSize={200}
            spacing={70}
            rings={12}
            strokeWidth={1.1}
            opacityRange={[0.22, 0.03]}
          />
        )}
        {geo && (
          <svg className="lp-threads" viewBox={`0 0 ${geo.w} ${geo.h}`} width={geo.w} height={geo.h} aria-hidden="true">
            {geo.threads.map((d, i) => (
              <g key={OFFERINGS[i].id} data-on={lit === OFFERINGS[i].id ? "" : undefined}>
                <path className="lp-thread" d={d} pathLength={1} />
                <path className="lp-thread__pulse" d={d} pathLength={1} style={{ animationDelay: `${-i * 0.9}s` }} />
              </g>
            ))}
          </svg>
        )}

        <div className="lp-why__core">
          <div ref={hubRef} className="lp-why__hub">
            <BrandLogo variant="standalone" background="light" width={wide ? 76 : 64} label="" />
          </div>
          <div className="lp-why__copy">
            <Headline className="lp-h2" lines={WHY.title} />
            {(compact ? [WHY.compact] : WHY.body).map((p, i) => (
              <p key={p} className="lp-body" {...enter(200 + i * 80)}>
                {p}
              </p>
            ))}
          </div>
        </div>

        <ul className="lp-why__tiles">
          {OFFERINGS.map((o, i) => (
            <li
              key={o.id}
              className="lp-tile"
              data-on={lit === o.id ? "" : undefined}
              style={wide ? { left: `${ARCH[i][0]}%`, top: `${ARCH[i][1]}%` } : undefined}
            >
              <Link
                to={session ? o.to : o.page}
                onPointerEnter={(e) => e.pointerType === "mouse" && setLit(o.id)}
                onPointerLeave={() => setLit(null)}
                onFocus={() => setLit(o.id)}
                onBlur={() => setLit(null)}
              >
                <TileFace o={o} />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
};

/** A window onto the savanna that opens to the full width of the screen. */
export const SavannaAct = ({ id = "savanna" }: { id?: string }) => (
  <section id={id} className="lp-savanna theme-light" data-sc-act="flow" data-track="enter" data-track-range="0.95 0.1">
    <div className="lp-savanna__frame theme-dark" data-track="pass" data-track-var="--pass">
      <div className="lp-savanna__scene" aria-hidden="true">
        <img className="lp-savanna__photo" src="/scenes/landscape.webp" width={1672} height={941} alt="" loading="lazy" decoding="async" />
        <img className="lp-savanna__mist" src="/scenes/hero-mist-800.webp" alt="" loading="lazy" decoding="async" />
      </div>
      <div className="lp-wrap lp-savanna__copy">
        <Headline className="lp-savanna__title" lines={PHILOSOPHY.title} />
        <div className="lp-savanna__text">
          <p className="lp-lede" {...enter(150)}>
            {PHILOSOPHY.lead}
          </p>
          {PHILOSOPHY.body.map((p, i) => (
            <p key={p} className="lp-body" {...enter(250 + i * 100)}>
              {p}
            </p>
          ))}
        </div>
      </div>
    </div>
  </section>
);
