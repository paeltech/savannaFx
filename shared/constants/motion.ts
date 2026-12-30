/**
 * Shared motion tokens for SavannaFX.
 * Plain data only, so Framer Motion, CSS and Reanimated can all consume it.
 */

/** Durations in milliseconds. */
export const Durations = {
  instant: 100,
  /** Hover, press, toggles. */
  fast: 160,
  /** Default for UI transitions. */
  base: 240,
  /** Page transitions, panels, reveals. */
  slow: 400,
  /** Expressive entrances and data reveals. */
  slower: 640,
  /** One cycle of ambient motion. */
  ambient: 6000,
} as const;

export type DurationName = keyof typeof Durations;

export type CubicBezier = [number, number, number, number];

/** Cubic-bezier control points `[x1, y1, x2, y2]`. */
export const Easings: Record<'standard' | 'enter' | 'exit' | 'inOut' | 'linear', CubicBezier> = {
  standard: [0.2, 0, 0, 1],
  enter: [0.22, 1, 0.36, 1],
  exit: [0.4, 0, 1, 1],
  inOut: [0.65, 0, 0.35, 1],
  linear: [0, 0, 1, 1],
};

export type EasingName = keyof typeof Easings;

/** Physics spring settings accepted by both Framer Motion and Reanimated. */
export interface SpringConfig {
  stiffness: number;
  damping: number;
  mass: number;
}

export const Springs: Record<'snappy' | 'press' | 'gentle' | 'bouncy', SpringConfig> = {
  /** Indicators, tabs, toggles. */
  snappy: { stiffness: 500, damping: 35, mass: 1 },
  /** Press feedback on buttons and cards. */
  press: { stiffness: 600, damping: 30, mass: 0.8 },
  /** Sheets, layout shifts, entrances. */
  gentle: { stiffness: 220, damping: 26, mass: 1 },
  /** Confirmations and playful accents. */
  bouncy: { stiffness: 380, damping: 16, mass: 1 },
};

export type SpringName = keyof typeof Springs;

/** Travel distances in px and scale factors for common transitions. */
export const MotionValues = {
  distanceSmall: 8,
  distance: 16,
  distanceLarge: 32,
  pressScale: 0.97,
  enterScale: 0.96,
} as const;

/** List stagger settings. Items after `maxItems` appear together. */
export const Stagger = {
  /** Delay between items in milliseconds. */
  step: 50,
  maxItems: 8,
} as const;

/** Returns the entrance delay in milliseconds for the item at `index`. */
export function staggerDelay(index: number, step: number = Stagger.step): number {
  return Math.min(Math.max(index, 0), Stagger.maxItems) * step;
}

/** Formats an easing curve as a CSS `cubic-bezier()` value. */
export function toCssEasing(easing: CubicBezier): string {
  return `cubic-bezier(${easing.join(', ')})`;
}
