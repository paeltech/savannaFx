import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { AccessibilityInfo, Animated, Easing, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { G, Path } from 'react-native-svg';
import { SHIELD_OUTLINE } from '../../../shared/brand/paths';
import {
  createTurbulence,
  getContourPath,
  getContourRings,
  getPatternColor,
  type ContourDisplacement,
  type ContourOptions,
  type ContourRing,
} from '../../../shared/brand/patterns';
import type { ThemeName } from '../../constants/Colors';
import { Durations, Easings } from '../../constants/Motion';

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

/** Nested shield contours. Fills its parent absolutely by default. */
export default function ShieldContour({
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
  const progress = useRef(new Animated.Value(reveal ? 0 : 1)).current;
  const w = width ?? size.width;
  const h = height ?? size.height;
  const [innerOpacity, outerOpacity] = opacityRange ?? [0.22, 0.74];
  const stroke = color ?? getPatternColor(background);

  useEffect(() => {
    if (!reveal) {
      progress.setValue(1);
      return;
    }
    let cancelled = false;
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: Durations.slower,
      easing: Easing.bezier(...Easings.enter),
      useNativeDriver: true,
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .catch(() => false)
      .then((reduce) => {
        if (cancelled) return;
        if (reduce) progress.setValue(1);
        else animation.start();
      });
    return () => {
      cancelled = true;
      animation.stop();
    };
  }, [reveal, progress]);

  const contour = useMemo(
    () =>
      getContourRings({
        width: w,
        height: h,
        centerX,
        centerY,
        innerSize,
        spacing,
        rings,
        maxRings,
        strokeWidth,
        opacityRange: [innerOpacity, outerOpacity],
      }),
    [w, h, centerX, centerY, innerSize, spacing, rings, maxRings, strokeWidth, innerOpacity, outerOpacity],
  );

  const displacement = displace ?? (turbulence > 0 ? createTurbulence(turbulence, phase) : undefined);

  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, styles.clip, style]}
      onLayout={({ nativeEvent: { layout } }) => {
        if (layout.width !== size.width || layout.height !== size.height) {
          setSize({ width: layout.width, height: layout.height });
        }
      }}
    >
      {contour.length > 0 && (
        <Animated.View
          style={{
            opacity: progress,
            transform: [{ scale: progress.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }) }],
          }}
        >
          <Svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none">
            {contour.map((ring) => {
              if (renderRing) {
                return (
                  <G key={ring.index}>
                    {renderRing(ring, { d: getContourPath(ring, displacement), stroke, strokeWidth })}
                  </G>
                );
              }
              const geometry = displacement
                ? { d: getContourPath(ring, displacement), strokeWidth }
                : { d: SHIELD_OUTLINE, transform: ring.transform, strokeWidth: ring.strokeWidth };
              return (
                <Path
                  key={ring.index}
                  {...geometry}
                  fill="none"
                  stroke={stroke}
                  strokeOpacity={ring.opacity}
                  strokeLinejoin="round"
                />
              );
            })}
          </Svg>
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
});
