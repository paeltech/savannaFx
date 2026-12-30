import { memo, useId, useMemo } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';
import { getContourPath, getContourRings } from '../../../shared/brand/patterns';
import { Palette } from '../../constants/Colors';

interface AuthBackdropProps {
  /** Vertical centre of the logo, in dp from the top of the screen. */
  centerY: number;
  /** Width of the logo. Contours frame it only when it is set. */
  logoWidth?: number;
  /** Where the content begins, in dp from the top. Contours fade out above it. */
  horizon: number;
  /** Where the wash has faded to the background, in dp from the top. */
  end: number;
}

/** Eased falloff, so each gradient fades out without a visible edge. */
const FALLOFF = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((offset) => ({ offset, alpha: 1 - offset * offset * (3 - 2 * offset) }));

function falloff(color: string, strength: number) {
  return FALLOFF.map(({ offset, alpha }) => <Stop key={offset} offset={offset} stopColor={color} stopOpacity={strength * alpha} />);
}

/** Copper wash falling from the top of the auth screens. */
function AuthBackdrop({ centerY, logoWidth = 0, horizon, end }: AuthBackdropProps) {
  const { width, height } = useWindowDimensions();
  const id = `wash${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const canvas = Math.max(1, Math.min(height, end));
  const cx = width / 2;
  const reach = Math.min(Math.max(width, 360), 620);
  const ry = Math.max(1, Math.min(reach * 0.8, canvas - centerY));

  const contours = useMemo(() => {
    if (!logoWidth) return [];
    const inner = Math.max(logoWidth * 2.2, 250);
    return getContourRings({ width, height, centerY: centerY / height, innerSize: inner, spacing: inner * 0.45, rings: 3, opacityRange: [1, 0.5] }).map((ring) => ({
      index: ring.index,
      opacity: ring.opacity,
      d: getContourPath(ring, undefined, 240),
    }));
  }, [width, height, centerY, logoWidth]);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={width} height={canvas}>
        <Defs>
          <LinearGradient id={`${id}sky`} x1="0" y1="0" x2="0" y2="1">
            {falloff(Palette.copperDark, 0.4)}
          </LinearGradient>
          <RadialGradient id={`${id}light`} cx="50%" cy="50%" rx="50%" ry="50%">
            {falloff(Palette.copper, 0.36)}
          </RadialGradient>
          <RadialGradient id={`${id}glow`} cx="50%" cy="50%" rx="50%" ry="50%">
            {falloff(Palette.copperDark, 0.18)}
          </RadialGradient>
          <LinearGradient id={`${id}line`} x1={0} y1={0} x2={0} y2={Math.max(1, horizon)} gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={Palette.copperLight} stopOpacity={0.14} />
            <Stop offset="0.55" stopColor={Palette.copperLight} stopOpacity={0.22} />
            <Stop offset="1" stopColor={Palette.copperLight} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width={width} height={canvas} fill={`url(#${id}sky)`} />
        <Ellipse cx={cx + reach * 0.3} cy={0} rx={reach * 1.1} ry={Math.min(canvas, reach * 1.3)} fill={`url(#${id}light)`} />
        <Ellipse cx={cx} cy={centerY} rx={reach * 0.85} ry={ry} fill={`url(#${id}glow)`} />
        {contours.map((c) => (
          <Path key={c.index} d={c.d} fill="none" stroke={`url(#${id}line)`} strokeWidth={1.2} strokeOpacity={c.opacity} strokeLinejoin="round" />
        ))}
      </Svg>
    </View>
  );
}

export default memo(AuthBackdrop);
