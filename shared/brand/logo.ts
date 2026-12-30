/**
 * Logo geometry and usage rules shared by both BrandLogo components.
 * Source: shared/brand/guidelines.md, "Logo system".
 */
import { Palette, type ThemeName } from '../constants/colors';
import { HORIZONTAL_PATHS, KUDU_OUTLINE, SHIELD_OUTLINE, STACKED_PATHS } from './paths';

export type LogoVariant = 'horizontal' | 'stacked' | 'standalone';
/** The surface the logo sits on. */
export type LogoBackground = ThemeName;

interface LogoSpec {
  viewBox: [number, number, number, number];
  /** Shield height in viewBox units. */
  shieldHeight: number;
  minWidth: number;
  defaultWidth: number;
  shield: string;
  kudu: string;
  wordmark?: string;
}

export const LOGO_SPECS: Record<LogoVariant, LogoSpec> = {
  horizontal: { viewBox: [0, 0, 837, 195], shieldHeight: 192, minWidth: 120, defaultWidth: 160, ...HORIZONTAL_PATHS },
  stacked: { viewBox: [-33, 0, 586, 344], shieldHeight: 253, minWidth: 90, defaultWidth: 160, ...STACKED_PATHS },
  standalone: {
    viewBox: [0, 0, 280, 303],
    shieldHeight: 300,
    minWidth: 24,
    defaultWidth: 40,
    shield: SHIELD_OUTLINE,
    kudu: KUDU_OUTLINE,
  },
};

/** Clear space on every side, as a fraction of shield height. */
export const LOGO_CLEAR_SPACE = 0.25;

export interface LogoLayer {
  id: 'shield' | 'kudu' | 'wordmark';
  d: string;
  fill: string;
  fillRule: 'evenodd' | 'nonzero';
}

export interface LogoLayout {
  viewBox: string;
  /** Artwork size in px, excluding clear space. */
  width: number;
  height: number;
  /** Required clear space on every side, in px. */
  clearSpace: number;
  layers: LogoLayer[];
}

/**
 * Resolves size, clear space and fills for a logo.
 * Widths below the brand minimum are raised to that minimum.
 *
 * - dark: Warm Copper shield, Obsidian kudu, Soft White wordmark
 * - light: primary version (Warm Copper shield, Obsidian kudu and wordmark)
 * - copper: all Obsidian with the kudu cut out
 */
export function getLogoLayout(
  variant: LogoVariant = 'horizontal',
  background: LogoBackground = 'dark',
  width?: number,
): LogoLayout {
  const spec = LOGO_SPECS[variant];
  const [, , vbWidth, vbHeight] = spec.viewBox;
  const w = Math.max(width ?? spec.defaultWidth, spec.minWidth);
  const scale = w / vbWidth;

  const layers: LogoLayer[] =
    background === 'copper'
      ? [{ id: 'shield', d: `${spec.shield} ${spec.kudu}`, fill: Palette.obsidian, fillRule: 'evenodd' }]
      : [
          { id: 'shield', d: spec.shield, fill: Palette.copper, fillRule: 'evenodd' },
          { id: 'kudu', d: spec.kudu, fill: Palette.obsidian, fillRule: 'evenodd' },
        ];

  if (spec.wordmark) {
    layers.push({
      id: 'wordmark',
      d: spec.wordmark,
      fill: background === 'dark' ? Palette.softWhite : Palette.obsidian,
      fillRule: 'nonzero',
    });
  }

  return {
    viewBox: spec.viewBox.join(' '),
    width: w,
    height: vbHeight * scale,
    clearSpace: spec.shieldHeight * scale * LOGO_CLEAR_SPACE,
    layers,
  };
}
