import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Extrapolation, interpolate, useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import type { Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { IconButton } from './Button';
import { goBack } from './navigation';
import Text from './Text';
import { Layout, Spacing, useGutter } from './theme';

export interface HeaderProps {
  title?: string;
  /** `false` hides the back button; a route is the fallback for deep links. */
  back?: boolean | Href;
  onBack?: () => void;
  /** Replaces the back button. */
  left?: ReactNode;
  right?: ReactNode;
  /** When set, the compact title and divider appear as the large title scrolls away. */
  scrollY?: SharedValue<number>;
  /** Scroll distance at which the compact title is fully shown. */
  collapseAt?: number;
}

/** Compact top bar. */
export default function Header({ title, back = true, onBack, left, right, scrollY, collapseAt = 64 }: HeaderProps) {
  const collapsing = Boolean(scrollY);
  const gutter = useGutter();
  const titleStyle = useAnimatedStyle(() => {
    if (!scrollY) return { opacity: 1, transform: [{ translateY: 0 }] };
    const t = interpolate(scrollY.value, [collapseAt * 0.5, collapseAt], [0, 1], Extrapolation.CLAMP);
    return { opacity: t, transform: [{ translateY: (1 - t) * 8 }] };
  });
  const divider = useAnimatedStyle(() => ({
    opacity: scrollY ? interpolate(scrollY.value, [collapseAt * 0.5, collapseAt], [0, 1], Extrapolation.CLAMP) : 1,
  }));

  return (
    <View style={styles.bar}>
      <View style={[styles.row, { paddingHorizontal: gutter }]}>
        {left ??
          (back !== false && (
            <IconButton icon={ArrowLeft} label="Back" onPress={onBack ?? (() => goBack(typeof back === 'boolean' ? '/home' : back))} />
          ))}
        <Animated.View style={[styles.title, titleStyle]} aria-hidden={collapsing} accessibilityElementsHidden={collapsing} importantForAccessibility={collapsing ? 'no-hide-descendants' : 'auto'}>
          {title ? (
            <Text variant="h4" numberOfLines={1} accessibilityRole={collapsing ? undefined : 'header'}>
              {title}
            </Text>
          ) : null}
        </Animated.View>
        {right && <View style={styles.right}>{right}</View>}
      </View>
      <Animated.View style={[styles.divider, divider]} />
    </View>
  );
}

export interface LargeTitleProps {
  title: string;
  eyebrow?: string;
  subtitle?: string;
  scrollY?: SharedValue<number>;
}

/** Large page title that fades as it scrolls under the compact header. */
export function LargeTitle({ title, eyebrow, subtitle, scrollY }: LargeTitleProps) {
  const style = useAnimatedStyle(() => {
    const y = scrollY ? scrollY.value : 0;
    return {
      opacity: interpolate(y, [0, 72], [1, 0], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(y, [-120, 0, 72], [1.06, 1, 0.96], Extrapolation.CLAMP) }],
    };
  });
  return (
    <Animated.View style={[styles.large, style]}>
      {eyebrow && (
        <Text variant="overline" tone="brand">
          {eyebrow}
        </Text>
      )}
      <Text variant="h1">{title}</Text>
      {subtitle && (
        <Text variant="body" tone="muted">
          {subtitle}
        </Text>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: Colors.background, zIndex: 2 },
  row: {
    width: '100%',
    maxWidth: Layout.maxWidth,
    alignSelf: 'center',
    height: Layout.headerHeight,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.item,
  },
  title: { flex: 1, minWidth: 0 },
  right: { flexDirection: 'row', alignItems: 'center', gap: Spacing.related },
  divider: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: Colors.border },
  large: { gap: Spacing.tight, transformOrigin: 'left center' },
});
