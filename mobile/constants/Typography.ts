/**
 * Mobile font binding. This is the only place the font family is defined.
 * To switch to Codec Pro, replace the four sources in `FontAssets`.
 */
import type { TextStyle } from 'react-native';
import { Outfit_300Light } from '@expo-google-fonts/outfit/300Light';
import { Outfit_400Regular } from '@expo-google-fonts/outfit/400Regular';
import { Outfit_700Bold } from '@expo-google-fonts/outfit/700Bold';
import { Outfit_800ExtraBold } from '@expo-google-fonts/outfit/800ExtraBold';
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
export const FontAssets: Record<string, number> = {
  [Fonts.light]: Outfit_300Light,
  [Fonts.regular]: Outfit_400Regular,
  [Fonts.bold]: Outfit_700Bold,
  [Fonts.extrabold]: Outfit_800ExtraBold,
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
