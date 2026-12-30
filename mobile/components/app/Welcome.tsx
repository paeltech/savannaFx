import { useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLogoLayout } from '../../../shared/brand/logo';
import { Colors } from '../../constants/Colors';
import { BRAND } from '../../content/brand';
import { Images } from '../../images';
import BrandLogo from '../brand/BrandLogo';
import { Reveal, RippleContours, tween, useReduceMotion } from '../motion';
import { Button, dockInset, Fade, gutterFor, Layout, Photo, Space, Spacing, Text } from '../ui';

const LOGO_WIDTH = 132;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;
/** Cut-out portrait whose chest fades away at the bottom. */
const PORTRAIT_RATIO = 480 / 770;
/** Height of the kudu's face within the portrait. */
const FACE_Y = 0.5;
/** Share of the portrait that may tuck behind the headline. */
const TUCK = 0.04;

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const [space, setSpace] = useState({ top: 0, width: 0, height: 0 });
  const compact = height < 700;
  const gutter = gutterFor(width);
  // Sized so "better trader." holds one line.
  const size = compact ? 36 : Math.min(48, Math.max(36, Math.floor((width - 2 * gutter) / 7.6)));

  const imageHeight = Math.min(space.height / (1 - TUCK), (space.width * 0.74) / PORTRAIT_RATIO, 640);
  const imageWidth = imageHeight * PORTRAIT_RATIO;
  const imageTop = space.top + space.height - imageHeight * (1 - TUCK);
  // The contours stay clear of the logo above and the headline below.
  const fieldTop = space.top - Space.sm;
  const fieldHeight = space.height + Space.sm + Space.xxl;

  const settle = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    settle.value = reduce ? 1 : tween(1, 'slow', 'enter');
  }, [reduce, settle]);
  const portrait = useAnimatedStyle(() => ({ opacity: settle.value, transform: [{ scale: 1.08 - 0.08 * settle.value }] }));

  return (
    <View style={[styles.root, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      {space.height > 80 && (
        <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <View style={[styles.field, { top: fieldTop, height: fieldHeight }]}>
            <RippleContours
              centerY={(imageTop - fieldTop + imageHeight * FACE_Y) / fieldHeight}
              innerSize={imageWidth}
              spacing={Math.max(imageWidth * 0.25, 56)}
              opacityRange={[0.9, 0.35]}
              strokeWidth={1.4}
              maxRings={10}
            />
            <Fade direction="up" start={0.86} />
            <Fade direction="down" start={0.74} />
          </View>
          <Animated.View style={[{ position: 'absolute', top: imageTop, left: (width - imageWidth) / 2, width: imageWidth, height: imageHeight }, portrait]}>
            <Photo source={Images.kuduWelcome} resizeMode="contain" style={styles.image} />
          </Animated.View>
        </View>
      )}

      <View style={[styles.column, { paddingHorizontal: gutter, paddingTop: insets.top + Space.md }]}>
        <Reveal distance={8}>
          <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -logoClear }} />
        </Reveal>
      </View>

      <View
        pointerEvents="none"
        style={styles.hero}
        onLayout={(e) => {
          const { y, width: w, height: h } = e.nativeEvent.layout;
          setSpace({ top: y, width: w, height: h });
        }}
      />

      <View style={[styles.column, { paddingHorizontal: gutter, paddingBottom: dockInset(insets.bottom) }]}>
        <Reveal delay={40} distance={12}>
          <Text variant="display" maxFontSizeMultiplier={1.2} style={{ fontSize: size, lineHeight: Math.round(size * 1.05), letterSpacing: -size * 0.03 }}>
            {BRAND.hero.join('\n')}
          </Text>
        </Reveal>
        <Reveal delay={80}>
          <Text tone="muted" style={styles.sub}>
            {BRAND.promise}
          </Text>
        </Reveal>
        <Reveal delay={120} style={styles.actions}>
          <Button label={BRAND.cta} size="lg" fullWidth onPress={() => router.push('/auth/signup')} />
          <Button label="Log in" size="lg" variant="secondary" fullWidth onPress={() => router.push('/auth/login')} />
        </Reveal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  field: { position: 'absolute', left: 0, right: 0 },
  hero: { flex: 1, minHeight: 0 },
  image: { width: '100%', height: '100%' },
  column: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center' },
  sub: { marginTop: Spacing.heading },
  actions: { gap: Spacing.item, marginTop: Spacing.title },
});
