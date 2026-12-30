import { memo, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { SHIELD_OUTLINE } from '../../../shared/brand/paths';
import { getPatternColor, type ContourRing } from '../../../shared/brand/patterns';
import { cachedRings } from '../brand/geometry';
import { Curves } from './tokens';
import { useReduceMotion } from './useMotion';

interface FieldProps {
  /** Centre of the rings as fractions of the area. */
  centerX?: number;
  centerY?: number;
  /** Width of the innermost ring in dp. */
  innerSize: number;
  /** Growth between rings in dp. */
  spacing: number;
  opacityRange?: [number, number];
  strokeWidth?: number;
  maxRings?: number;
}

function useField({ centerX = 0.5, centerY = 0.5, innerSize, spacing, opacityRange = [0.25, 0.75], strokeWidth = 1.25, maxRings = 18 }: FieldProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [a, b] = opacityRange;
  const rings = useMemo(() => {
    return cachedRings({ ...size, centerX, centerY, innerSize, spacing, strokeWidth, maxRings, opacityRange: [a, b] });
  }, [size, centerX, centerY, innerSize, spacing, strokeWidth, maxRings, a, b]);
  const onLayout = (e: { nativeEvent: { layout: { width: number; height: number } } }) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== size.width || height !== size.height) setSize({ width, height });
  };
  return { size, rings, onLayout };
}

/** Neighbouring rings share a layer, which caps the number of full-screen SVG surfaces. */
const MAX_LAYERS = 4;
const STROKE = getPatternColor('dark');

const Rings = memo(function Rings({ rings, width, height }: { rings: ContourRing[]; width: number; height: number }) {
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} fill="none">
      {rings.map((ring) => (
        <Path key={ring.index} d={SHIELD_OUTLINE} transform={ring.transform} stroke={STROKE} strokeWidth={ring.strokeWidth} strokeOpacity={ring.opacity} strokeLinejoin="round" />
      ))}
    </Svg>
  );
});

function RippleLayer({ rings, order, width, height }: { rings: ContourRing[]; order: number; width: number; height: number }) {
  const progress = useSharedValue(0);
  useEffect(() => {
    progress.value = withDelay(order * 90, withTiming(1, { duration: 600, easing: Curves.enter }));
  }, [order, progress]);
  const style = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.85 + 0.15 * progress.value }],
  }));
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [rings[0].cx, rings[0].cy, 0] }, style]}>
      <Rings rings={rings} width={width} height={height} />
    </Animated.View>
  );
}

/** Contours that ripple outward from the centre. */
export function RippleContours(props: FieldProps) {
  const reduce = useReduceMotion();
  const { size, rings, onLayout } = useField(props);
  const layers = useMemo(() => {
    const per = Math.max(1, Math.ceil(rings.length / MAX_LAYERS));
    return Array.from({ length: Math.ceil(rings.length / per) }, (_, i) => rings.slice(i * per, (i + 1) * per));
  }, [rings]);
  return (
    <View style={[StyleSheet.absoluteFill, styles.clip]} onLayout={onLayout} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {reduce
        ? rings.length > 0 && <Rings rings={rings} {...size} />
        : layers.map((layer, i) => <RippleLayer key={i} rings={layer} order={i} {...size} />)}
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
