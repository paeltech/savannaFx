import { useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import type { ThemeName } from "@shared/constants/colors";
import { SHIELD_OUTLINE } from "@shared/brand/paths";
import {
  createTurbulence,
  getContourPath,
  getContourRings,
  getPatternColor,
  type ContourDisplacement,
  type ContourOptions,
  type ContourRing,
} from "@shared/brand/patterns";
import { Durations } from "@shared/constants/motion";
import { playEntrance, prefersReducedMotion } from "@/lib/entrance";
import { cn } from "@/lib/utils";
import { useElementSize } from "./use-element-size";

export interface ShieldContourProps extends Partial<ContourOptions> {
  /** Surface behind the pattern. Ignored when `color` is set. */
  background?: ThemeName;
  color?: string;
  /** 0 (settled) to 1 (jagged). */
  turbulence?: number;
  /** Advance over time to move the turbulence. */
  phase?: number;
  /** Custom per-point displacement. Overrides `turbulence`. */
  displace?: ContourDisplacement;
  /** Draws the rings outward once on mount. Skipped with reduced motion. */
  reveal?: boolean;
  /** Replaces the default rendering of each ring, e.g. for custom animation. */
  renderRing?: (ring: ContourRing, defaults: { d: string; stroke: string; strokeWidth: number }) => ReactNode;
  className?: string;
}

const DRAW = [
  { strokeDasharray: "0 1", opacity: 0 },
  { strokeDasharray: "1 1", opacity: 1 },
];

/**
 * Nested shield contours that fill their container. Position it with
 * `className`, typically `absolute inset-0` inside a relative parent.
 */
const ShieldContour = ({
  width,
  height,
  centerX,
  centerY,
  innerSize,
  spacing,
  rings,
  maxRings,
  strokeWidth = 1.65,
  opacityRange,
  background = "dark",
  color,
  turbulence = 0,
  phase = 0,
  displace,
  reveal = false,
  renderRing,
  className,
}: ShieldContourProps) => {
  const [ref, size] = useElementSize<HTMLDivElement>();
  const [reduceMotion] = useState(() => reveal && prefersReducedMotion());
  const w = width ?? size.width;
  const h = height ?? size.height;
  const [innerOpacity, outerOpacity] = opacityRange ?? [0.22, 0.74];
  const stroke = color ?? getPatternColor(background);

  const contour = useMemo(
    () =>
      getContourRings({
        width: w,
        height: h,
        centerX,
        centerY,
        innerSize,
        spacing,
        rings,
        maxRings,
        strokeWidth,
        opacityRange: [innerOpacity, outerOpacity],
      }),
    [w, h, centerX, centerY, innerSize, spacing, rings, maxRings, strokeWidth, innerOpacity, outerOpacity],
  );

  const displacement = displace ?? (turbulence > 0 ? createTurbulence(turbulence, phase) : undefined);
  const [revealed, setRevealed] = useState(false);
  const animate = reveal && !reduceMotion && !revealed;
  const drawn = contour.length > 0;

  useLayoutEffect(() => {
    if (!animate || !drawn || !ref.current) return;
    const animations = Array.from(ref.current.querySelectorAll("path[pathLength]"), (path, i) =>
      playEntrance(path, DRAW, "slower", i * (Durations.instant / 2)),
    );
    const last = animations[animations.length - 1];
    if (last) last.onfinish = () => setRevealed(true);
    else setRevealed(true);
    return () => animations.forEach((a) => a?.cancel());
  }, [animate, drawn, ref]);

  return (
    <div ref={ref} aria-hidden="true" className={cn("pointer-events-none h-full w-full overflow-hidden", className)}>
      {contour.length > 0 && (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" className="block" focusable="false">
          {contour.map((ring) => {
            if (renderRing) {
              return (
                <g key={ring.index}>
                  {renderRing(ring, { d: getContourPath(ring, displacement), stroke, strokeWidth })}
                </g>
              );
            }
            const common = {
              d: displacement ? getContourPath(ring, displacement) : SHIELD_OUTLINE,
              stroke,
              strokeWidth: displacement ? strokeWidth : ring.strokeWidth,
              strokeOpacity: ring.opacity,
              strokeLinejoin: "round" as const,
            };
            return (
              <g key={ring.index} transform={displacement ? undefined : ring.transform} data-ring={ring.index}>
                <path {...common} pathLength={animate ? 1 : undefined} />
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};

export default ShieldContour;
