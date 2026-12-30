/**
 * Mobile font binding. This is the only place the font family is defined.
 * To switch to Codec Pro, replace the four files in `FontAssets`.
 */
import type { TextStyle } from 'react-native';
import { TypeScale, type FontRole, type TypeVariant } from '../../shared/constants/typography';

export { FontWeights, TypeScale } from '../../shared/constants/typography';
export type { FontRole, TypeVariant } from '../../shared/constants/typography';

/** Font family names registered with expo-font. Each weight is its own family. */
export const Fonts: Record<FontRole, string> = {
  light: 'SavannaFX-Light',
  regular: 'SavannaFX-Regular',
  bold: 'SavannaFX-Bold',
  extrabold: 'SavannaFX-ExtraBold',
};

/** Font files passed to `useFonts` in the root layout. */
export const FontAssets = {
  [Fonts.light]: require('../assets/fonts/outfit/Outfit-Light.ttf'),
  [Fonts.regular]: require('../assets/fonts/outfit/Outfit-Regular.ttf'),
  [Fonts.bold]: require('../assets/fonts/outfit/Outfit-Bold.ttf'),
  [Fonts.extrabold]: require('../assets/fonts/outfit/Outfit-ExtraBold.ttf'),
};

/** Add to any text style that shows prices or changing numbers. */
export const tabularNums: TextStyle = { fontVariant: ['tabular-nums'] };

/** Ready-made React Native text styles for every shared type variant. */
export const Typography = Object.fromEntries(
  (Object.keys(TypeScale) as TypeVariant[]).map((variant) => {
    const style = TypeScale[variant];
    const textStyle: TextStyle = {
      fontFamily: Fonts[style.weight],
      fontSize: style.fontSize,
      lineHeight: style.lineHeight,
      letterSpacing: style.letterSpacing * style.fontSize,
      ...(style.uppercase ? { textTransform: 'uppercase' as const } : null),
      ...(style.tabular ? tabularNums : null),
    };
    return [variant, textStyle];
  }),
) as Record<TypeVariant, TextStyle>;
