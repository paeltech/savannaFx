import { createContext, useContext } from 'react';
import type { LucideIcon } from 'lucide-react-native';
import { Colors, Themes, type StatusTone, type ThemeColors, type ThemeName } from '../../constants/Colors';

export const Space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;
export const Radius = { sm: 8, md: 12, lg: 16, xl: 24, pill: 999 } as const;

export const Layout = {
  /** Horizontal screen padding. */
  gutter: 20,
  /** Content width cap on tablets and wide windows. */
  maxWidth: 640,
  /** Narrower cap for forms. */
  formWidth: 440,
  headerHeight: 56,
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
