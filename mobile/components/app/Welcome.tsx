import { useEffect, useState } from 'react';
import { Image, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLogoLayout } from '../../../shared/brand/logo';
import { Colors } from '../../constants/Colors';
import { Images } from '../../images';
import { dockInset } from '../auth/useAuthForm';
import BrandLogo from '../brand/BrandLogo';
import { Reveal, tween, useReduceMotion } from '../motion';
import { Button, Layout, Space, Text } from '../ui';

const LOGO_WIDTH = 132;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;
/** The portrait fades into the app background on every edge and below the chest. */
const PORTRAIT_RATIO = 800 / 1067;

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const reduce = useReduceMotion();
  const [space, setSpace] = useState({ width: 0, height: 0 });
  const compact = height < 700;
  const size = compact ? 40 : Math.min(52, Math.max(44, width * 0.125));

  // Horn tips sit 13% down the portrait; the chest fades out just behind the headline.
  const imageHeight = Math.max(space.height / 0.72, Math.min(space.width / PORTRAIT_RATIO, space.height / 0.6));
  const imageWidth = imageHeight * PORTRAIT_RATIO;

  const settle = useSharedValue(reduce ? 1 : 0);
  useEffect(() => {
    settle.value = reduce ? 1 : tween(1, 'slower', 'enter');
  }, [reduce, settle]);
  const portrait = useAnimatedStyle(() => ({ opacity: settle.value, transform: [{ scale: 1.08 - 0.08 * settle.value }] }));

  return (
    <View style={[styles.root, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={[styles.column, styles.top, { paddingTop: insets.top + Space.md }]}>
        <Reveal distance={8}>
          <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -logoClear }} />
        </Reveal>
      </View>

      <View
        pointerEvents="none"
        style={styles.hero}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onLayout={(e) => setSpace({ width: e.nativeEvent.layout.width, height: e.nativeEvent.layout.height })}
      >
        {space.height > 80 && (
          <Animated.View style={[{ position: 'absolute', top: -imageHeight * 0.1, left: (space.width - imageWidth) / 2, width: imageWidth, height: imageHeight }, portrait]}>
            <Image source={Images.kuduWelcome} resizeMode="cover" style={styles.image} accessibilityIgnoresInvertColors />
          </Animated.View>
        )}
      </View>

      <View style={[styles.column, { paddingBottom: dockInset(insets.bottom) }]}>
        <Reveal delay={120} distance={20}>
          <Text variant="display" maxFontSizeMultiplier={1.2} style={{ fontSize: size, lineHeight: Math.round(size * 1.05), letterSpacing: -size * 0.03 }}>
            {'Read the\nmarket.'}
          </Text>
        </Reveal>
        <Reveal delay={220}>
          <Text tone="muted" style={styles.sub}>
            Trading education, made clear.
          </Text>
        </Reveal>
        <Reveal delay={320} style={[styles.actions, compact && styles.actionsCompact]}>
          <Button label="Create account" size="lg" fullWidth onPress={() => router.push('/auth/signup')} />
          <Button label="Log in" size="lg" variant="secondary" fullWidth onPress={() => router.push('/auth/login')} />
        </Reveal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  top: { zIndex: 1 },
  hero: { flex: 1, minHeight: 0 },
  image: { width: '100%', height: '100%' },
  column: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', paddingHorizontal: Space.xxl },
  sub: { marginTop: Space.md },
  actions: { gap: Space.md, marginTop: Space.xxxl },
  actionsCompact: { marginTop: Space.xl },
});
