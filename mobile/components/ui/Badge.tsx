import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Text from './Text';
import { Radius, toneColors, useTheme, type IconType, type Tone } from './theme';

export interface BadgeProps {
  /** Status colors always carry a text label. */
  label: string;
  tone?: Tone;
  icon?: IconType;
  style?: StyleProp<ViewStyle>;
}

export default function Badge({ label, tone = 'neutral', icon: Icon, style }: BadgeProps) {
  const { fg, bg } = toneColors(useTheme(), tone);
  return (
    <View style={[styles.badge, { backgroundColor: bg }, style]}>
      {Icon && <Icon size={13} color={fg} strokeWidth={2.2} />}
      <Text variant="caption" weight="bold" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.pill,
  },
});
