import { useId } from "react";
import type { ThemeName } from "@shared/constants/colors";
import { CREST_TILE, getPatternColor } from "@shared/brand/patterns";
import { cn } from "@/lib/utils";

export interface CrestRepeatProps {
  /** Surface behind the pattern. Ignored when `color` is set. */
  background?: ThemeName;
  color?: string;
  /** Tile scale. 1 matches the master pattern (170 × 280 px). */
  scale?: number;
  /** Line opacity from 0 to 1. Default 0.75. */
  opacity?: number;
  className?: string;
}

/** Tiled crest pattern for occasional panels. Keep logos off it. */
const CrestRepeat = ({ background = "dark", color, scale = 1, opacity = CREST_TILE.opacity, className }: CrestRepeatProps) => {
  const id = `crest-${useId().replace(/:/g, "")}`;

  return (
    <svg
      aria-hidden="true"
      focusable="false"
      width="100%"
      height="100%"
      className={cn("pointer-events-none block h-full w-full", className)}
    >
      <defs>
        <pattern
          id={id}
          width={CREST_TILE.width}
          height={CREST_TILE.height}
          patternUnits="userSpaceOnUse"
          patternTransform={`scale(${scale})`}
        >
          <g fill="none" stroke={color ?? getPatternColor(background)} strokeWidth={CREST_TILE.strokeWidth}>
            {CREST_TILE.transforms.map((transform) => (
              <path key={transform} d={CREST_TILE.d} transform={transform} />
            ))}
          </g>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} opacity={opacity} />
    </svg>
  );
};

export default CrestRepeat;
