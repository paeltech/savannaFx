/**
 * Shared typography tokens for SavannaFX.
 * Roles are independent of the font family. Each platform binds the family in
 * one place: `src/fonts.css` (web) and `mobile/constants/Typography.ts` (mobile).
 */

export type FontRole = 'light' | 'regular' | 'bold' | 'extrabold';

/** The four brand weights, matching the Codec Pro roles. */
export const FontWeights: Record<FontRole, 300 | 400 | 700 | 800> = {
  light: 300,
  regular: 400,
  bold: 700,
  extrabold: 800,
};

export interface TypeStyle {
  /** Size in px (dp on mobile). */
  fontSize: number;
  /** Line height in px. */
  lineHeight: number;
  weight: FontRole;
  /** Letter spacing in em. */
  letterSpacing: number;
  uppercase?: boolean;
  /** Use tabular figures so numbers keep a fixed width. */
  tabular?: boolean;
}

export type TypeVariant =
  | 'display'
  | 'h1'
  | 'h2'
  | 'h3'
  | 'h4'
  | 'bodyLarge'
  | 'body'
  | 'bodySmall'
  | 'label'
  | 'caption'
  | 'overline'
  | 'numeric'
  | 'numericLarge';

/** Type scale for app and dashboard UI. */
export const TypeScale: Record<TypeVariant, TypeStyle> = {
  display: { fontSize: 40, lineHeight: 44, weight: 'extrabold', letterSpacing: -0.02 },
  h1: { fontSize: 32, lineHeight: 38, weight: 'extrabold', letterSpacing: -0.02 },
  h2: { fontSize: 24, lineHeight: 30, weight: 'bold', letterSpacing: -0.01 },
  h3: { fontSize: 20, lineHeight: 26, weight: 'bold', letterSpacing: -0.01 },
  h4: { fontSize: 17, lineHeight: 24, weight: 'bold', letterSpacing: 0 },
  bodyLarge: { fontSize: 18, lineHeight: 28, weight: 'light', letterSpacing: 0 },
  body: { fontSize: 16, lineHeight: 24, weight: 'regular', letterSpacing: 0 },
  bodySmall: { fontSize: 14, lineHeight: 20, weight: 'regular', letterSpacing: 0 },
  label: { fontSize: 14, lineHeight: 20, weight: 'bold', letterSpacing: 0.01 },
  caption: { fontSize: 12, lineHeight: 16, weight: 'regular', letterSpacing: 0.01 },
  overline: { fontSize: 12, lineHeight: 16, weight: 'bold', letterSpacing: 0.12, uppercase: true },
  numeric: { fontSize: 16, lineHeight: 24, weight: 'regular', letterSpacing: 0, tabular: true },
  numericLarge: { fontSize: 32, lineHeight: 38, weight: 'bold', letterSpacing: -0.01, tabular: true },
};
