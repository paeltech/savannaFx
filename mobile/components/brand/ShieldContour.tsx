import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { SHIELD_OUTLINE } from '../../../shared/brand/paths';
import { createTurbulence, getContourPath, getPatternColor, type ContourDisplacement, type ContourOptions, type ContourRing } from '../../../shared/brand/patterns';
import type { ThemeName } from '../../constants/Colors';
import { Durations, Easings } from '../../constants/Motion';
import { useReduceMotion } from '../motion/useMotion';
import { cachedRings } from './geometry';

export interface ShieldContourProps extends Partial<ContourOptions> {
  /** Surface behind the pattern. Ignored when `color` is set. */
  background?: ThemeName;
  color?: string;
  /** 0 (settled) to 1 (jagged). */
  turbulence?: number;
  /** Advance over time to move the turbulence. */
  phase?: number;
  /** Custom per-point displacement. Overrides `turbulence`. */
  displace?: ContourDisplacement;
  /** Expands the field into place once on mount. Skipped with reduced motion. */
  reveal?: boolean;
  /** Replaces the default rendering of each ring with react-native-svg elements. */
  renderRing?: (ring: ContourRing, defaults: { d: string; stroke: string; strokeWidth: number }) => ReactNode;
  style?: StyleProp<ViewStyle>;
}

const ENTER = Easing.bezier(...Easings.enter);

function Reveal({ children }: { children: ReactNode }) {
  const reduce = useReduceMotion();
  const [motion] = useState(() => {
    const progress = new Animated.Value(reduce ? 1 : 0);
    return { progress, style: { opacity: progress, transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }] } };
  });

  useEffect(() => {
    if (reduce) {
      motion.progress.setValue(1);
      return;
    }
    const animation = Animated.timing(motion.progress, { toValue: 1, duration: Durations.slow, easing: ENTER, useNativeDriver: true });
    animation.start();
    return () => animation.stop();
  }, [reduce, motion]);

  return <Animated.View style={motion.style}>{children}</Animated.View>;
}

/** Nested shield contours. Fills its parent absolutely by default. */
function ShieldContour({
  width,
  height,
  centerX,
  centerY,
  innerSize,
  spacing,
  rings,
  maxRings,
  strokeWidth = 1.65,
  opacityRange,
  background = 'dark',
  color,
  turbulence = 0,
  phase = 0,
  displace,
  reveal = false,
  renderRing,
  style,
}: ShieldContourProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const measured = useRef(size);
  const w = width ?? size.width;
  const h = height ?? size.height;
  const stroke = color ?? getPatternColor(background);
  const contour = cachedRings({ width: w, height: h, centerX, centerY, innerSize, spacing, rings, maxRings, strokeWidth, opacityRange });
  const displacement = displace ?? (turbulence > 0 ? createTurbulence(turbulence, phase) : undefined);

  const svg = contour.length > 0 && (
    <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
      {contour.map((ring) => {
        if (renderRing) {
          return <G key={ring.index}>{renderRing(ring, { d: getContourPath(ring, displacement), stroke, strokeWidth })}</G>;
        }
        const geometry = displacement
          ? { d: getContourPath(ring, displacement), strokeWidth }
          : { d: SHIELD_OUTLINE, transform: ring.transform, strokeWidth: ring.strokeWidth };
        return <Path key={ring.index} {...geometry} fill="none" stroke={stroke} strokeOpacity={ring.opacity} strokeLinejoin="round" />;
      })}
    </Svg>
  );

  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[styles.clip, style]}
      onLayout={
        width !== undefined && height !== undefined
          ? undefined
          : ({ nativeEvent: { layout } }) => {
              if (layout.width !== measured.current.width || layout.height !== measured.current.height) {
                measured.current = { width: layout.width, height: layout.height };
                setSize(measured.current);
              }
            }
      }
    >
      {svg && (reveal ? <Reveal>{svg}</Reveal> : svg)}
    </View>
  );
}

/** Callers pass `opacityRange` inline, so it is compared by value. */
function same(a: ShieldContourProps, b: ShieldContourProps) {
  const keys = Object.keys(a) as (keyof ShieldContourProps)[];
  if (keys.length !== Object.keys(b).length) return false;
  return keys.every((k) =>
    k === 'opacityRange' ? a.opacityRange?.[0] === b.opacityRange?.[0] && a.opacityRange?.[1] === b.opacityRange?.[1] : a[k] === b[k],
  );
}

export default memo(ShieldContour, same);

const styles = StyleSheet.create({
  clip: { ...StyleSheet.absoluteFill, overflow: 'hidden' },
});
