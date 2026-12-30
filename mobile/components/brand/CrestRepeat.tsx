import { memo, useId } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, G, Path, Pattern, Rect } from 'react-native-svg';
import { CREST_TILE, getPatternColor } from '../../../shared/brand/patterns';
import type { ThemeName } from '../../constants/Colors';

export interface CrestRepeatProps {
  /** Surface behind the pattern. Ignored when `color` is set. */
  background?: ThemeName;
  color?: string;
  /** Tile scale. 1 matches the master pattern (170 × 280). */
  scale?: number;
  /** Line opacity from 0 to 1. Default 0.75. */
  opacity?: number;
  style?: StyleProp<ViewStyle>;
}

/** Tiled crest pattern for occasional panels. Fills its parent absolutely by default. */
function CrestRepeat({
  background = 'dark',
  color,
  scale = 1,
  opacity = CREST_TILE.opacity,
  style,
}: CrestRepeatProps) {
  const id = `crest${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <View
      pointerEvents="none"
      importantForAccessibility="no-hide-descendants"
      accessibilityElementsHidden
      style={[StyleSheet.absoluteFill, { opacity, overflow: 'hidden' }, style]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <Pattern
            id={id}
            width={CREST_TILE.width * scale}
            height={CREST_TILE.height * scale}
            patternUnits="userSpaceOnUse"
          >
            <G transform={`scale(${scale})`} fill="none" stroke={color ?? getPatternColor(background)} strokeWidth={CREST_TILE.strokeWidth}>
              {CREST_TILE.transforms.map((transform) => (
                <Path key={transform} d={CREST_TILE.d} transform={transform} />
              ))}
            </G>
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export default memo(CrestRepeat);
