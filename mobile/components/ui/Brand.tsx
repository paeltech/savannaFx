import { memo, useId, type ReactNode } from 'react';
import { Platform, StyleSheet, View, type ImageSourcePropType, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { Colors, Themes, withAlpha, type ThemeName } from '../../constants/Colors';
import CrestRepeat from '../brand/CrestRepeat';
import ShieldContour from '../brand/ShieldContour';
import PressableScale from '../motion/PressableScale';
import Photo from './Photo';
import { Radius, Spacing, ThemeContext } from './theme';

interface FadeProps {
  color?: string;
  direction?: 'down' | 'up' | 'right' | 'left';
  from?: number;
  to?: number;
  /** Offset (0–1) where the fade begins. */
  start?: number;
  style?: StyleProp<ViewStyle>;
}

const VECTORS = { down: [0, 0, 0, 1], up: [0, 1, 0, 0], right: [0, 0, 1, 0], left: [1, 0, 0, 0] } as const;
const CSS_SIDES = { down: 'bottom', up: 'top', right: 'right', left: 'left' } as const;

function SvgFade({ color = Colors.background, direction = 'down', from = 0, to = 1, start = 0, style }: FadeProps) {
  const id = `fade${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [x1, y1, x2, y2] = VECTORS[direction];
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

/** Browsers paint a CSS gradient far more cheaply than an SVG. */
function CssFade({ color = Colors.background, direction = 'down', from = 0, to = 1, start = 0, style }: FadeProps) {
  const backgroundImage = `linear-gradient(to ${CSS_SIDES[direction]}, ${withAlpha(color, from)} ${start * 100}%, ${withAlpha(color, to)} 100%)`;
  return <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundImage } as ViewStyle, style]} />;
}

/** Linear fade from transparent to `color`, filling its parent. */
export const Fade = memo(Platform.OS === 'web' ? CssFade : SvgFade);

const DARK_RANGE: [number, number] = [0.4, 0.05];
const LIGHT_RANGE: [number, number] = [0.3, 0.04];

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
          <Photo source={image} style={styles.image} />
          <Fade color={Colors.background} from={0.15} to={0.95} />
        </>
      ) : pattern === 'contour' ? (
        <ShieldContour background={theme} centerX={1} centerY={0.1} innerSize={90} spacing={44} strokeWidth={1.1} maxRings={9} opacityRange={theme === 'dark' ? DARK_RANGE : LIGHT_RANGE} />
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
