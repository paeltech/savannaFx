/**
 * Shared color tokens for SavannaFX, used by both web and mobile.
 * This file is the single source of truth: the web Tailwind theme and CSS
 * variables are generated from it, and mobile reads it directly.
 */

/** Fixed brand colors. These never change with the theme. */
export const Palette = {
  /** Warm Copper: accents, primary actions. Never use as text on Soft White. */
  copper: '#C49F8C',
  /** Charcoal: raised surfaces and borders. */
  charcoal: '#373737',
  /** Obsidian: the default background and text on copper or light surfaces. */
  obsidian: '#161616',
  /** Soft White: text on dark surfaces and occasional light sections. */
  softWhite: '#EFEFEF',
  /** Lighter copper for hover and gradient highlights on dark surfaces. */
  copperLight: '#D6B8A8',
  /** Deeper copper for pressed states and gradients. */
  copperDark: '#B08A76',
} as const;

export type StatusTone = 'gain' | 'loss' | 'warning' | 'info';

/**
 * Semantic colors for one theme.
 * Status colors (gain, loss, warning, info) must always be paired with an
 * icon or a text label.
 */
export interface ThemeColors {
  /** Page background. */
  background: string;
  /** Primary text and icons. */
  foreground: string;
  /** Secondary text, one step below foreground. */
  foregroundSecondary: string;
  /** Tertiary text: captions, timestamps, placeholders. */
  foregroundSubtle: string;

  /** Cards and panels. */
  card: string;
  cardForeground: string;
  /** Elements raised above a card: popovers, inputs, nested panels. */
  surfaceRaised: string;
  popover: string;
  popoverForeground: string;

  /**
   * Accent color for fills, text and icons. Copper in the dark theme and
   * Obsidian in the light and copper themes, so it is always legible as text.
   */
  primary: string;
  /** Text and icons on a primary fill. */
  primaryForeground: string;
  /** Hover or pressed primary fill. */
  primaryHover: string;
  /** Quiet tinted fill for selected or highlighted items. */
  primaryMuted: string;

  secondary: string;
  secondaryForeground: string;
  /** Neutral fill for tracks, skeletons and inactive chips. */
  muted: string;
  /** Muted body text. */
  mutedForeground: string;
  /** Hover fill for menus and ghost controls. */
  accent: string;
  accentForeground: string;

  border: string;
  /** Stronger border for emphasis and control outlines. */
  borderStrong: string;
  input: string;
  ring: string;

  gain: string;
  loss: string;
  warning: string;
  info: string;
  /** Tinted fills to sit behind status text. */
  gainMuted: string;
  lossMuted: string;
  warningMuted: string;
  infoMuted: string;
  /** Text and icons on a solid status fill. */
  statusForeground: string;

  destructive: string;
  destructiveForeground: string;
}

/** Dark theme. Both apps are dark-first. */
export const Colors: ThemeColors = {
  background: Palette.obsidian,
  foreground: Palette.softWhite,
  foregroundSecondary: '#CFCFCF',
  foregroundSubtle: '#949494',

  card: '#1F1F1F',
  cardForeground: Palette.softWhite,
  surfaceRaised: '#2A2A2A',
  popover: '#1F1F1F',
  popoverForeground: Palette.softWhite,

  primary: Palette.copper,
  primaryForeground: Palette.obsidian,
  primaryHover: Palette.copperLight,
  primaryMuted: '#2E2927',

  secondary: Palette.charcoal,
  secondaryForeground: Palette.softWhite,
  muted: Palette.charcoal,
  mutedForeground: '#A8A8A8',
  accent: '#2A2A2A',
  accentForeground: Palette.copper,

  border: Palette.charcoal,
  borderStrong: '#5C5C5C',
  input: '#5C5C5C',
  ring: Palette.copper,

  gain: '#6CC08B',
  loss: '#F08080',
  warning: '#E3B94F',
  info: '#7FB0E0',
  gainMuted: '#222E26',
  lossMuted: '#352525',
  warningMuted: '#332D1E',
  infoMuted: '#252C32',
  statusForeground: Palette.obsidian,

  destructive: '#F08080',
  destructiveForeground: Palette.obsidian,
};

/** Light theme for occasional Soft White sections. Accent text is Obsidian. */
export const LightColors: ThemeColors = {
  background: Palette.softWhite,
  foreground: Palette.obsidian,
  foregroundSecondary: Palette.charcoal,
  foregroundSubtle: '#5E5E5E',

  card: '#E3E3E3',
  cardForeground: Palette.obsidian,
  surfaceRaised: '#D6D6D6',
  popover: Palette.softWhite,
  popoverForeground: Palette.obsidian,

  primary: Palette.obsidian,
  primaryForeground: Palette.softWhite,
  primaryHover: Palette.charcoal,
  primaryMuted: '#E6DCD6',

  secondary: '#D6D6D6',
  secondaryForeground: Palette.obsidian,
  muted: '#D6D6D6',
  mutedForeground: '#4F4F4F',
  accent: '#D6D6D6',
  accentForeground: Palette.obsidian,

  border: '#C9C9C9',
  borderStrong: '#8A8A8A',
  input: '#8A8A8A',
  ring: Palette.obsidian,

  gain: '#1A6239',
  loss: '#A02328',
  warning: '#704F00',
  info: '#1C5590',
  gainMuted: '#D5E2D8',
  lossMuted: '#EDD8D8',
  warningMuted: '#EAE0C8',
  infoMuted: '#D6DFE9',
  statusForeground: Palette.softWhite,

  destructive: '#A02328',
  destructiveForeground: Palette.softWhite,
};

/** Theme for content placed on a Warm Copper field. Everything reads in Obsidian. */
export const CopperColors: ThemeColors = {
  background: Palette.copper,
  foreground: Palette.obsidian,
  foregroundSecondary: '#2A2320',
  foregroundSubtle: '#3D322C',

  card: Palette.copperLight,
  cardForeground: Palette.obsidian,
  surfaceRaised: '#DFC6B9',
  popover: Palette.copperLight,
  popoverForeground: Palette.obsidian,

  primary: Palette.obsidian,
  primaryForeground: Palette.softWhite,
  primaryHover: Palette.charcoal,
  primaryMuted: Palette.copperLight,

  secondary: Palette.copperLight,
  secondaryForeground: Palette.obsidian,
  muted: Palette.copperDark,
  mutedForeground: '#332A25',
  accent: Palette.copperLight,
  accentForeground: Palette.obsidian,

  border: '#9C7A68',
  borderStrong: '#6E5548',
  input: '#6E5548',
  ring: Palette.obsidian,

  gain: Palette.obsidian,
  loss: Palette.obsidian,
  warning: Palette.obsidian,
  info: Palette.obsidian,
  gainMuted: Palette.copperLight,
  lossMuted: Palette.copperLight,
  warningMuted: Palette.copperLight,
  infoMuted: Palette.copperLight,
  statusForeground: Palette.softWhite,

  destructive: Palette.obsidian,
  destructiveForeground: Palette.softWhite,
};

export const Themes = {
  dark: Colors,
  light: LightColors,
  copper: CopperColors,
} as const;

export type ThemeName = keyof typeof Themes;

/** Ordered series colors for charts on dark surfaces. */
export const ChartColors = [
  Palette.copper,
  Colors.info,
  Colors.gain,
  Colors.warning,
  Colors.foregroundSecondary,
  Colors.loss,
] as const;

function hexToRgb(hex: string): [number, number, number] {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.replace(/./g, '$&$&') : value;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as [number, number, number];
}

/**
 * Returns a token color with transparency, e.g. `withAlpha(Colors.primary, 0.12)`.
 * @param hex Six- or three-digit hex color.
 * @param alpha Opacity from 0 to 1.
 */
export function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/**
 * Converts a hex color to the `"H S% L%"` triplet used by the web CSS variables.
 */
export function hexToHslTriplet(hex: string): string {
  const [r, g, b] = hexToRgb(hex).map((c) => c / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  let h = 0;
  let s = 0;
  if (d !== 0) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  const round = (n: number) => Math.round(n * 100) / 100;
  return `${round(h)} ${round(s * 100)}% ${round(l * 100)}%`;
}
