import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { SHIELD_OUTLINE } from '../../../shared/brand/paths';
import { getContourRings, getPatternColor, type ContourRing } from '../../../shared/brand/patterns';
import { Curves } from './tokens';
import { useReduceMotion } from './useMotion';

interface FieldProps {
  /** Centre of the rings as fractions of the area. */
  centerX?: number;
  centerY?: number;
  /** Width of the innermost ring, as a fraction of the shorter side. */
  inner?: number;
  /** Smallest width of the innermost ring in dp, for framing fixed-size content. */
  minInner?: number;
  /** Growth between rings, as a fraction of the shorter side. */
  gap?: number;
  /** Width of the innermost ring in dp. Overrides `inner` and `minInner`. */
  innerSize?: number;
  /** Growth between rings in dp. Overrides `gap`. */
  spacing?: number;
  opacityRange?: [number, number];
  strokeWidth?: number;
  maxRings?: number;
}

function useField({ centerX = 0.5, centerY = 0.5, inner = 0.6, minInner = 0, gap = 0.2, innerSize, spacing, opacityRange = [0.25, 0.75], strokeWidth = 1.25, maxRings = 24 }: FieldProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [a, b] = opacityRange;
  const rings = useMemo(() => {
    const side = Math.min(Math.min(size.width, size.height), 520);
    return getContourRings({ ...size, centerX, centerY, innerSize: innerSize ?? Math.max(side * inner, minInner), spacing: spacing ?? side * gap, strokeWidth, maxRings, opacityRange: [a, b] });
  }, [size, centerX, centerY, inner, minInner, gap, innerSize, spacing, strokeWidth, maxRings, a, b]);
  const onLayout = (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };
  return { size, rings, onLayout };
}

function Rings({ rings, width, height }: { rings: ContourRing[]; width: number; height: number }) {
  const stroke = getPatternColor('dark');
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      {rings.map((ring) => (
        <Path key={ring.index} d={SHIELD_OUTLINE} transform={ring.transform} stroke={stroke} strokeWidth={ring.strokeWidth} strokeOpacity={ring.opacity} strokeLinejoin="round" />
      ))}
    </Svg>
  );
}

function RippleRing({ ring, width, height, reduce }: { ring: ContourRing; width: number; height: number; reduce: boolean }) {
  const progress = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    progress.value = reduce ? 1 : withDelay(ring.index * 70, withTiming(1, { duration: 800, easing: Curves.enter }));
  }, [reduce, ring.index, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.8 + 0.2 * progress.value }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [ring.cx, ring.cy, 0] }, style]}>
      <Rings rings={[ring]} width={width} height={height} />
    </Animated.View>
  );
}

/** Contours that ripple outward from the centre, one ring after another. */
export function RippleContours(props: FieldProps) {
  const reduce = useReduceMotion();
  const { size, rings, onLayout } = useField({ maxRings: 18, ...props });
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} onLayout={onLayout} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {rings.map((ring) => (
        <RippleRing key={ring.index} ring={ring} {...size} reduce={reduce} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
