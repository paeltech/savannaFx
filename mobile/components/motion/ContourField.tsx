import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';
import { SHIELD_OUTLINE } from '../../../shared/brand/paths';
import { getContourRings, getPatternColor, type ContourRing } from '../../../shared/brand/patterns';
import { Curves, Durations, spring, tween } from './tokens';
import { useAmbientLoop, useReduceMotion } from './useMotion';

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
  opacityRange?: [number, number];
  strokeWidth?: number;
  maxRings?: number;
}

function useField({ centerX = 0.5, centerY = 0.5, inner = 0.6, minInner = 0, gap = 0.2, opacityRange = [0.25, 0.75], strokeWidth = 1.25, maxRings = 24 }: FieldProps) {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [a, b] = opacityRange;
  const rings = useMemo(() => {
    const side = Math.min(Math.min(size.width, size.height), 520);
    return getContourRings({ ...size, centerX, centerY, innerSize: Math.max(side * inner, minInner), spacing: side * gap, strokeWidth, maxRings, opacityRange: [a, b] });
  }, [size, centerX, centerY, inner, minInner, gap, strokeWidth, maxRings, a, b]);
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

function DriftGroup({ rings, width, height, depth, drift, enter, touchX, touchY, pulse }: {
  rings: ContourRing[];
  width: number;
  height: number;
  depth: number;
  drift: SharedValue<number>;
  enter: SharedValue<number>;
  touchX: SharedValue<number>;
  touchY: SharedValue<number>;
  pulse: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => {
    const wave = drift.value - 0.5;
    const reach = 1 - depth * 0.6;
    const scale = 0.9 + 0.1 * enter.value + wave * 0.05 * reach + pulse.value * (0.04 + depth * 0.08);
    return {
      opacity: enter.value,
      transform: [
        { translateX: touchX.value * 28 * reach },
        { translateY: touchY.value * 28 * reach + wave * 14 * reach + (1 - enter.value) * 40 },
        { scale },
      ],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, { transformOrigin: [rings[0].cx, rings[0].cy, 0] }, style]}>
      <Rings rings={rings} width={width} height={height} />
    </Animated.View>
  );
}

const GROUPS = 4;

/** Slowly drifting contours that lean toward a touch and ripple when tapped. */
export function InteractiveContours(props: FieldProps) {
  const reduce = useReduceMotion();
  const { size, rings, onLayout } = useField({ maxRings: 16, ...props });
  const drift = useAmbientLoop({ duration: Durations.ambient });
  const enter = useSharedValue(reduce ? 1 : 0);
  const touchX = useSharedValue(0);
  const touchY = useSharedValue(0);
  const pulse = useSharedValue(0);
  const { width, height } = size;

  useEffect(() => {
    enter.value = reduce ? 1 : withDelay(150, withTiming(1, { duration: 1100, easing: Curves.enter }));
  }, [reduce, enter]);

  const gesture = usePanGesture({
    enabled: !reduce && width > 0,
    minDistance: 0,
    onBegin: (e) => {
      touchX.value = spring((e.x / width - 0.5) * 2, 'gentle');
      touchY.value = spring((e.y / height - 0.5) * 2, 'gentle');
      pulse.value = tween(1, 'base', 'enter');
    },
    onUpdate: (e) => {
      touchX.value = spring((e.x / width - 0.5) * 2, 'gentle');
      touchY.value = spring((e.y / height - 0.5) * 2, 'gentle');
    },
    onFinalize: () => {
      touchX.value = spring(0, 'bouncy');
      touchY.value = spring(0, 'bouncy');
      pulse.value = spring(0, 'gentle');
    },
  });

  const groups = useMemo(() => {
    const per = Math.ceil(rings.length / GROUPS) || 1;
    return Array.from({ length: GROUPS }, (_, i) => rings.slice(i * per, (i + 1) * per)).filter((g) => g.length > 0);
  }, [rings]);

  return (
    <GestureDetector gesture={gesture}>
      <View style={[StyleSheet.absoluteFill, styles.clip]} onLayout={onLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" testID="interactive-contours">
        {groups.map((group, i) => (
          <DriftGroup key={i} rings={group} width={width} height={height} depth={i / GROUPS} drift={drift} enter={enter} touchX={touchX} touchY={touchY} pulse={pulse} />
        ))}
      </View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
