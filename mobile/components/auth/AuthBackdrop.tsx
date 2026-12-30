import { useId } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg';
import { Palette } from '../../constants/Colors';

const STRENGTH = 0.28;
/** Space kept clear at the bottom for the docked actions. */
const DOCK_CLEARANCE = 180;
/** Smooth falloff, so the glow fades out without a visible edge. */
const FALLOFF = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.9, 1].map((offset) => ({ offset, opacity: STRENGTH * (1 - offset) ** 1.6 }));

/** Soft copper glow behind the auth screens. `centerY` is in dp from the top of the screen. */
export default function AuthBackdrop({ centerY }: { centerY: number }) {
  const { width, height } = useWindowDimensions();
  const id = `glow${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const ry = Math.max(1, Math.min(height * 0.42, 380, height - DOCK_CLEARANCE - centerY));
  const rx = Math.min(Math.max(width * 0.95, 340), 560, ry * 1.6);
  const canvas = Math.min(height, centerY + ry);

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" aria-hidden>
      <Svg width={width} height={canvas}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" rx="50%" ry="50%">
            {FALLOFF.map(({ offset, opacity }) => (
              <Stop key={offset} offset={offset} stopColor={Palette.copperDark} stopOpacity={opacity} />
            ))}
          </RadialGradient>
        </Defs>
        <Ellipse cx={width / 2} cy={centerY} rx={rx} ry={ry} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}
