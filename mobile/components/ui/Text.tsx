import { Text as RNText, type TextProps as RNTextProps } from 'react-native';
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

const headings: TypeVariant[] = ['display', 'h1', 'h2', 'h3'];

export default function Text({ variant, tone, weight, align, tabular, inline, style, ...rest }: TextProps) {
  const c = useTheme();
  const type = variant ?? (inline ? undefined : 'body');
  const resolved = tone ?? (inline ? undefined : 'default');
  return (
    <RNText
      accessibilityRole={variant && headings.includes(variant) ? 'header' : undefined}
      {...rest}
      style={[
        type && Typography[type],
        resolved && { color: c[toneKey[resolved]] },
        weight && { fontFamily: Fonts[weight] },
        align && { textAlign: align },
        tabular && tabularNums,
        style,
      ]}
    />
  );
}
