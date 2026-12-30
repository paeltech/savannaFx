import { useId, useState } from 'react';
import { StyleSheet, View, type DimensionValue, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useAmbientLoop } from '../motion/useMotion';
import { Radius, Spacing, useTheme } from './theme';

export interface SkeletonProps {
  width?: DimensionValue;
  height?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
}

/** Placeholder block with a moving shimmer. */
export default function Skeleton({ width = '100%', height = 16, radius = Radius.sm, style }: SkeletonProps) {
  const c = useTheme();
  const id = `shimmer${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [w, setW] = useState(0);
  const loop = useAmbientLoop({ duration: 1400, reverse: false });
  const band = useAnimatedStyle(() => ({ transform: [{ translateX: -w + loop.value * w * 2 }] }));

  return (
    <View onLayout={(e) => setW(e.nativeEvent.layout.width)} style={[styles.block, { width, height, borderRadius: radius, backgroundColor: c.surfaceRaised }, style]}>
      {w > 0 && (
        <Animated.View style={[{ width: w, height }, band]}>
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={c.foreground} stopOpacity={0} />
                <Stop offset="0.5" stopColor={c.foreground} stopOpacity={0.08} />
                <Stop offset="1" stopColor={c.foreground} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Rect width={w} height={height} fill={`url(#${id})`} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

/** Card-shaped placeholder. */
export function SkeletonCard({ lines = 2, height }: { lines?: number; height?: number }) {
  const c = useTheme();
  return (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border, minHeight: height }]}>
      <View style={styles.row}>
        <Skeleton width="40%" height={20} />
        <Skeleton width={56} height={22} radius={Radius.pill} />
      </View>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} width={i === lines - 1 ? '65%' : '100%'} height={14} />
      ))}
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
      <Skeleton width="60%" height={32} />
      <Skeleton width="35%" height={14} />
      <Skeleton height={200} radius={Radius.lg} />
      <SkeletonCard lines={3} />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { overflow: 'hidden' },
  card: { borderRadius: Radius.lg, borderWidth: 1, padding: Spacing.card, gap: Spacing.item },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  list: { gap: Spacing.item },
});
