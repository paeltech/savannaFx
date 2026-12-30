import { useId, type ReactNode } from 'react';
import { Image, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Colors, Themes, type ThemeName } from '../../constants/Colors';
import CrestRepeat from '../brand/CrestRepeat';
import ShieldContour from '../brand/ShieldContour';
import PressableScale from '../motion/PressableScale';
import { Radius, Spacing, ThemeContext } from './theme';

/** Linear fade from transparent to `color`, filling its parent. */
export function Fade({ color = Colors.background, direction = 'down', from = 0, to = 1, start = 0, style }: {
  color?: string;
  direction?: 'down' | 'up' | 'right' | 'left';
  from?: number;
  to?: number;
  /** Offset (0–1) where the fade begins. */
  start?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const id = `fade${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [x1, y1, x2, y2] = { down: [0, 0, 0, 1], up: [0, 1, 0, 0], right: [0, 0, 1, 0], left: [1, 0, 0, 0] }[direction];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>
      <Svg width="100%" height="100%" preserveAspectRatio="none">
        <Defs>
          <LinearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
            <Stop offset={start} stopColor={color} stopOpacity={from} />
            <Stop offset="1" stopColor={color} stopOpacity={to} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

export interface BrandPanelProps {
  children?: ReactNode;
  theme?: ThemeName;
  pattern?: 'contour' | 'crest' | 'none';
  /** Photograph behind the content, darkened for legibility. */
  image?: ImageSourcePropType;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

/** Feature panel with a brand pattern or photograph. Keep financial data off it. */
export function BrandPanel({ children, theme = 'dark', pattern = 'contour', image, onPress, accessibilityLabel, style }: BrandPanelProps) {
  const c = Themes[theme];
  const bg = theme === 'dark' ? c.card : c.background;
  const content = (
    <>
      {image ? (
        <>
          <Image source={image} resizeMode="cover" style={styles.image} accessibilityIgnoresInvertColors />
          <Fade color={Colors.background} from={0.15} to={0.95} />
        </>
      ) : pattern === 'contour' ? (
        <ShieldContour background={theme} centerX={1} centerY={0.1} innerSize={90} spacing={44} strokeWidth={1.1} maxRings={9} opacityRange={theme === 'dark' ? [0.4, 0.05] : [0.3, 0.04]} />
      ) : pattern === 'crest' ? (
        <>
          <CrestRepeat background={theme} scale={0.4} opacity={theme === 'dark' ? 0.22 : 0.18} />
          <Fade color={bg} direction="left" from={0} to={1} start={0.1} />
        </>
      ) : null}
      {children}
    </>
  );
  const panel = [styles.panel, { backgroundColor: bg, borderColor: theme === 'dark' ? c.border : bg }, style];
  return (
    <ThemeContext.Provider value={image ? 'dark' : theme}>
      {onPress ? (
        <PressableScale onPress={onPress} scaleTo={0.98} accessibilityLabel={accessibilityLabel} style={panel}>
          {content}
        </PressableScale>
      ) : (
        <View style={panel}>{content}</View>
      )}
    </ThemeContext.Provider>
  );
}

const styles = StyleSheet.create({
  panel: { borderRadius: Radius.xl, borderWidth: 1, overflow: 'hidden', padding: Spacing.card, gap: Spacing.item },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
});
