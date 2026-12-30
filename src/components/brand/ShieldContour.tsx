import { useMemo, useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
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
import { seconds, tween } from "@/lib/animations";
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
  const reduceMotion = useReducedMotion();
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
                {animate ? (
                  <motion.path
                    {...common}
                    initial={{ pathLength: 0, opacity: 0 }}
                    animate={{ pathLength: 1, opacity: 1 }}
                    transition={{ ...tween("slower"), delay: ring.index * (seconds("instant") / 2) }}
                    onAnimationComplete={ring.index === contour.length - 1 ? () => setRevealed(true) : undefined}
                  />
                ) : (
                  <path {...common} />
                )}
              </g>
            );
          })}
        </svg>
      )}
    </div>
  );
};

export default ShieldContour;
