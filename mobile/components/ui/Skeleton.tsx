import type { ReactNode } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useAmbientLoop } from '../motion/useMotion';
import { Radius, Spacing, useTheme } from './theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** One gentle pulse for a whole group of placeholders. */
function Pulse({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const loop = useAmbientLoop({ duration: 700 });
  const pulse = useAnimatedStyle(() => ({ opacity: 1 - 0.45 * loop.value }));
  return (
    <Animated.View style={[style, pulse]}>
      {children}
    </Animated.View>
  );
}

function Block({ width = '100%', height = 16, radius = Radius.sm, style }: SkeletonProps) {
  const c = useTheme();
  return <View style={[{ width, height, borderRadius: radius, backgroundColor: c.surfaceRaised }, style]} />;
}

/** Placeholder block. */
export default function Skeleton({ width = '100%', style, ...rest }: SkeletonProps) {
  return (
    <Pulse style={[{ width }, style]}>
      <Block {...rest} />
    </Pulse>
  );
}

/** Card-shaped placeholder. */
export function SkeletonCard({ lines = 2, height }: { lines?: number; height?: number }) {
  const c = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, minHeight: height }]}>
      <Pulse style={styles.lines}>
        <View style={styles.row}>
          <Block width="40%" height={20} />
          <Block width={56} height={22} radius={Radius.pill} />
        </View>
        {Array.from({ length: lines }, (_, i) => (
          <Block key={i} width={i === lines - 1 ? '65%' : '100%'} height={14} />
        ))}
      </Pulse>
    </View>
  );
}

/** Loading placeholder for a list screen. */
export function SkeletonList({ count = 4, lines = 2 }: { count?: number; lines?: number }) {
  return (
    <View style={styles.list} accessible accessibilityRole="progressbar" accessibilityLabel="Loading" testID="skeleton">
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} lines={lines} />
      ))}
    </View>
  );
}

/** Loading placeholder for a detail screen. */
export function SkeletonDetail() {
  return (
    <View style={styles.list} accessible accessibilityRole="progressbar" accessibilityLabel="Loading" testID="skeleton">
      <Pulse style={styles.list}>
        <Block width="60%" height={32} />
        <Block width="35%" height={14} />
        <Block height={200} radius={Radius.lg} />
      </Pulse>
      <SkeletonCard lines={3} />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.card },
  lines: { gap: Spacing.item },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: { gap: Spacing.group },
});
