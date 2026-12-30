import { Text as RNText, type TextProps as RNTextProps, type TextStyle } from 'react-native';
import type { ThemeColors } from '../../constants/Colors';
import { Fonts, Typography, tabularNums, type FontRole, type TypeVariant } from '../../constants/Typography';
import { useTheme } from './theme';

export type TextTone = 'default' | 'secondary' | 'muted' | 'subtle' | 'brand' | 'onBrand' | 'gain' | 'loss' | 'warning' | 'info';

const toneKey: Record<TextTone, keyof ThemeColors> = {
  default: 'foreground',
  secondary: 'foregroundSecondary',
  muted: 'mutedForeground',
  subtle: 'foregroundSubtle',
  brand: 'primary',
  onBrand: 'primaryForeground',
  gain: 'gain',
  loss: 'loss',
  warning: 'warning',
  info: 'info',
};

export interface TextProps extends RNTextProps {
  variant?: TypeVariant;
  tone?: TextTone;
  weight?: FontRole;
  align?: 'left' | 'center' | 'right';
  /** Tabular figures for prices and changing numbers. */
  tabular?: boolean;
  /** Nested span that inherits its parent's style. */
  inline?: boolean;
}

const headings = new Set<TypeVariant>(['display', 'h1', 'h2', 'h3']);

// Shared style objects, so unchanged text keeps the same style between renders.
const colors = new Map<string, TextStyle>();
function colorStyle(color: string): TextStyle {
  let style = colors.get(color);
  if (!style) colors.set(color, (style = { color }));
  return style;
}
const weights = Object.fromEntries(Object.entries(Fonts).map(([role, fontFamily]) => [role, { fontFamily }])) as Record<FontRole, TextStyle>;
const aligns: Record<'left' | 'center' | 'right', TextStyle> = { left: { textAlign: 'left' }, center: { textAlign: 'center' }, right: { textAlign: 'right' } };

export default function Text({ variant, tone, weight, align, tabular, inline, style, ...rest }: TextProps) {
  const c = useTheme();
  const type = variant ?? (inline ? undefined : 'body');
  const resolved = tone ?? (inline ? undefined : 'default');
  return (
    <RNText
      accessibilityRole={variant && headings.has(variant) ? 'header' : undefined}
      {...rest}
      style={[
        type && Typography[type],
        resolved && colorStyle(c[toneKey[resolved]]),
        weight && weights[weight],
        align && aligns[align],
        tabular && tabularNums,
        style,
      ]}
    />
  );
}
