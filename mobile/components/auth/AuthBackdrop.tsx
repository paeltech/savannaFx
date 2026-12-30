import { useId, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { SHIELD_OUTLINE } from '../../../shared/brand/paths';
import { getContourRings } from '../../../shared/brand/patterns';
import { Colors, Palette } from '../../constants/Colors';
import { useAmbientLoop } from '../motion/useMotion';

interface AuthBackdropProps {
  /** Vertical centre of the logo, in dp from the top of the screen. */
  focusY: number;
  /** Width of the logo, or 0 when none is shown. */
  focusWidth: number;
  /** Where the form begins, in dp from the top of the screen. */
  horizon: number;
  /** Dims the light when text sits directly on the backdrop. */
  quiet?: boolean;
}

interface BloomProps {
  id: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  color: string;
  strength: number;
}

/** Soft pool of light. */
function Bloom({ id, x, y, rx, ry, color, strength }: BloomProps) {
  return (
    <>
      <Defs>
        <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
          <Stop offset="0" stopColor={color} stopOpacity={strength} />
          <Stop offset="0.4" stopColor={color} stopOpacity={strength * 0.55} />
          <Stop offset="0.7" stopColor={color} stopOpacity={strength * 0.18} />
          <Stop offset="1" stopColor={color} stopOpacity={0} />
        </RadialGradient>
      </Defs>
      <Ellipse cx={x} cy={y} rx={rx} ry={ry} fill={`url(#${id})`} />
    </>
  );
}

/** Copper dusk light and shield contours behind the auth screens. */
export default function AuthBackdrop({ focusY, focusWidth, horizon, quiet = false }: AuthBackdropProps) {
  const { width, height } = useWindowDimensions();
  const id = `dusk${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const drift = useAmbientLoop({ duration: 7000 });
  const sway = useAnimatedStyle(() => ({ opacity: 0.82 + 0.18 * drift.value, transform: [{ translateX: (drift.value - 0.5) * 36 }] }));

  const cx = width / 2;
  const reach = Math.max(Math.min(width, 640), 380);
  const core = quiet ? Math.min(width, 440) * 1.3 : Math.max(focusWidth * 1.65, 230);

  const rings = useMemo(
    () => getContourRings({ width, height, centerY: focusY / height, innerSize: core, spacing: 62, strokeWidth: 1.4, rings: 10, opacityRange: quiet ? [0.5, 0.1] : [0.95, 0.2] }),
    [width, height, focusY, core, quiet],
  );

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.clip]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}sky`} x1="0" y1="0" x2={width * 0.6} y2={horizon + 80} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={Palette.copperDark} stopOpacity={0.6} />
            <Stop offset="0.5" stopColor={Palette.copperDark} stopOpacity={0.62} />
            <Stop offset="1" stopColor={Palette.copper} stopOpacity={0.8} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={height} fill={`url(#${id}sky)`} />
        <Bloom id={`${id}high`} x={width * 1.1} y={focusY * 0.6} rx={reach * 0.8} ry={reach * 0.8} color={Palette.copper} strength={0.9} />
      </Svg>

      <Animated.View style={[StyleSheet.absoluteFill, sway]}>
        <Svg width={width} height={height}>
          <Bloom id={`${id}low`} x={0} y={horizon} rx={reach * 1.05} ry={reach * 0.75} color={Palette.copperLight} strength={1} />
          <Bloom id={`${id}side`} x={width} y={horizon + 20} rx={reach * 0.75} ry={reach * 0.55} color={Palette.copper} strength={0.9} />
        </Svg>
      </Animated.View>

      <Svg width={width} height={height} style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id={`${id}line`} x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={Palette.softWhite} stopOpacity={0.95} />
            <Stop offset="0.5" stopColor={Palette.copperLight} stopOpacity={0.7} />
            <Stop offset="1" stopColor={Palette.copper} stopOpacity={0.35} />
          </LinearGradient>
          {/* Keeps the field behind the logo dark and calm. */}
          <RadialGradient id={`${id}calm`} cx="50%" cy="50%" rx="50%" ry="50%">
            <Stop offset="0" stopColor={Colors.background} stopOpacity={0.92} />
            <Stop offset="0.4" stopColor={Colors.background} stopOpacity={0.82} />
            <Stop offset="0.7" stopColor={Colors.background} stopOpacity={0.4} />
            <Stop offset="1" stopColor={Colors.background} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={cx} cy={focusY} rx={core * 0.85} ry={core * 0.68} fill={`url(#${id}calm)`} />
        <G fill="none" stroke={`url(#${id}line)`} strokeLinejoin="round">
          {rings.map((ring) => (
            <Path key={ring.index} d={SHIELD_OUTLINE} transform={ring.transform} strokeWidth={ring.strokeWidth} strokeOpacity={ring.opacity} />
          ))}
        </G>
        {quiet && <Rect width={width} height={height} fill={Colors.background} fillOpacity={0.5} />}
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({ clip: { overflow: 'hidden' } });
