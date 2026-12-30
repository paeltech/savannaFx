import { StyleSheet, useWindowDimensions, View } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getLogoLayout } from '../../../shared/brand/logo';
import { Colors } from '../../constants/Colors';
import BrandLogo from '../brand/BrandLogo';
import { InteractiveContours, Reveal } from '../motion';
import { Button, Fade, Layout, Space, Text } from '../ui';

const LOGO_WIDTH = 168;

export default function Welcome() {
  const insets = useSafeAreaInsets();
  const { width, height } = useWindowDimensions();
  const compact = height < 700;
  const wide = width > 700;
  const size = compact ? 46 : Math.min(64, Math.max(52, width * 0.15));
  const clear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;
  const headline = { fontSize: size, lineHeight: Math.round(size * 1.04), letterSpacing: -size * 0.03 };

  return (
    <View style={styles.root}>
      <View style={[styles.field, { top: compact ? '58%' : '50%' }]}>
        <InteractiveContours centerY={0.62} inner={0.34} gap={0.17} opacityRange={[0.85, 0.3]} strokeWidth={1.3} />
        <Fade direction="up" to={1} start={0.7} />
      </View>
      <View pointerEvents="box-none" style={[styles.content, { paddingTop: insets.top + (compact ? Space.md : Space.xxl) }]}>
        <Reveal pointerEvents="none" distance={8}>
          <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -clear }} />
        </Reveal>
        <View pointerEvents="none" accessible accessibilityRole="header" accessibilityLabel="Read the market." style={{ marginTop: compact ? Space.lg : wide ? 64 : 44 }}>
          <Reveal delay={100} distance={32} duration="slower">
            <Text variant="display" style={headline} maxFontSizeMultiplier={1.2}>
              Read the
            </Text>
          </Reveal>
          <Reveal delay={200} distance={32} duration="slower">
            <Text variant="display" style={headline} maxFontSizeMultiplier={1.2}>
              market.
            </Text>
          </Reveal>
        </View>
        <Reveal delay={320} pointerEvents="none">
          <Text variant="bodyLarge" tone="secondary" style={styles.sub}>
            Learn the fundamentals. Build a disciplined process.
          </Text>
        </Reveal>
        <Reveal delay={420} style={[styles.actions, { marginTop: compact ? Space.xl : Space.xxxl }]}>
          <Button label="Start learning" size="lg" onPress={() => router.push('/auth/signup')} style={styles.primary} />
          <Button label="Log in" size="lg" variant="outline" onPress={() => router.push('/auth/login')} style={{ backgroundColor: Colors.background }} />
        </Reveal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background, overflow: 'hidden' },
  field: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  content: { width: '100%', maxWidth: Layout.maxWidth, alignSelf: 'center', paddingHorizontal: 28 },
  sub: { marginTop: Space.lg, maxWidth: 320 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: Space.md },
  primary: { flexGrow: 1, maxWidth: 260 },
});
