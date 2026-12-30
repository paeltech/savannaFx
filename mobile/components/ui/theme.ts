import { createContext, useContext } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Themes, type StatusTone, type ThemeColors, type ThemeName } from '../../constants/Colors';

/** Base spacing scale. */
export const Space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

/** Shared spacing roles, so every screen keeps the same rhythm. */
export const Spacing = {
  /** Between an icon and its label, or a title and its subtitle. */
  tight: Space.xs,
  /** Between related controls, chips and lines of copy. */
  related: Space.sm,
  /** Between items in a list or section, and between blocks inside a card. */
  item: Space.md,
  /** Below a section heading. */
  heading: Space.lg,
  /** Between distinct blocks in one section, such as a carousel and the list below it. */
  group: Space.xxl,
  /** Inside cards, panels and list rows. */
  card: Space.lg,
  /** Between form fields. */
  field: Space.lg,
  /** Between sections of a page, and below its title. */
  section: Space.xxl,
  /** Between the varied sections of an overview page such as Home. */
  sectionWide: Space.xxxl,
  /** Inside centred status and empty-state panels. */
  panel: Space.xxl,
} as const;

/** Bottom padding for actions docked at the foot of a screen. */
export const dockInset = (inset: number) => Math.max(inset, Space.lg);
export const Radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const Layout = {
  /** Horizontal screen padding. */
  gutter: Space.lg,
  /** Content width cap on tablets and wide windows. */
  maxWidth: 640,
  /** Narrower cap for forms. */
  formWidth: 440,
  headerHeight: 64,
  tabBarHeight: 64,
} as const;

export type IconType = LucideIcon;
export type Tone = 'neutral' | 'brand' | StatusTone;

export const ThemeContext = createContext<ThemeName>('dark');

export function useThemeName(): ThemeName {
  return useContext(ThemeContext);
}

/** Colors for the surface this component sits on. */
export function useTheme(): ThemeColors {
  return Themes[useContext(ThemeContext)] ?? Colors;
}

/** Foreground and tinted background for a tone. */
export function toneColors(c: ThemeColors, tone: Tone): { fg: string; bg: string } {
  switch (tone) {
    case 'neutral':
      return { fg: c.foregroundSecondary, bg: c.surfaceRaised };
    case 'brand':
      return { fg: c.primary, bg: c.primaryMuted };
    default:
      return { fg: c[tone], bg: c[`${tone}Muted`] };
  }
}
