import type { ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Themes, type ThemeName } from '../../constants/Colors';
import type { HapticKind } from '../motion/haptics';
import PressableScale from '../motion/PressableScale';
import { Radius, Spacing, ThemeContext, useThemeName } from './theme';

export interface CardProps {
  children?: ReactNode;
  /** Makes the card tappable with press feedback. */
  onPress?: () => void;
  /** `light` and `copper` re-theme everything inside the card. */
  variant?: 'default' | 'raised' | 'outline' | 'light' | 'copper';
  padding?: number;
  gap?: number;
  selected?: boolean;
  disabled?: boolean;
  feedback?: HapticKind;
  accessibilityLabel?: string;
  testID?: string;
  style?: StyleProp<ViewStyle>;
}

const looks = Object.fromEntries(
  (Object.keys(Themes) as ThemeName[]).map((name) => {
    const c = Themes[name];
    return [
      name,
      {
        default: { backgroundColor: c.card, borderColor: c.border },
        raised: { backgroundColor: c.surfaceRaised, borderColor: c.surfaceRaised },
        outline: { backgroundColor: 'transparent', borderColor: c.border },
        light: { backgroundColor: c.background, borderColor: c.background },
        copper: { backgroundColor: c.background, borderColor: c.background },
      },
    ];
  }),
) as Record<ThemeName, Record<NonNullable<CardProps['variant']>, ViewStyle>>;

export default function Card({ children, onPress, variant = 'default', padding = Spacing.card, gap, selected, disabled, feedback, accessibilityLabel, testID, style }: CardProps) {
  const parent = useThemeName();
  const name: ThemeName = variant === 'light' || variant === 'copper' ? variant : parent;
  const c = Themes[name];
  const look = looks[name][variant];
  const cardStyle = [styles.card, look, { padding, gap }, selected && { borderColor: c.primary, backgroundColor: c.primaryMuted }, style];

  const body = onPress ? (
    <PressableScale onPress={onPress} disabled={disabled} feedback={feedback} accessibilityLabel={accessibilityLabel} accessibilityState={selected === undefined ? undefined : { selected }} testID={testID} scaleTo={0.98} style={cardStyle}>
      {children}
    </PressableScale>
  ) : (
    <View testID={testID} style={cardStyle}>
      {children}
    </View>
  );
  return name === parent ? body : <ThemeContext.Provider value={name}>{body}</ThemeContext.Provider>;
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, borderWidth: 1, overflow: 'hidden' },
});
