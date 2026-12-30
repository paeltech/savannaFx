import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';
import { getLogoLayout } from '../../../shared/brand/logo';
import { Colors, withAlpha } from '../../constants/Colors';
import BrandLogo from '../brand/BrandLogo';
import ShieldContour from '../brand/ShieldContour';
import { DrawnCheck, haptic, PressableScale, Reveal, useShake } from '../motion';
import { Button, Fade, FieldError, IconTile, Layout, Radius, Row, Screen, Space, Text, type IconType } from '../ui';

const LOGO_WIDTH = 140;
/** Below this height the contours would read as a stray sliver. */
const MIN_ART_HEIGHT = 120;
const logoClear = getLogoLayout('horizontal', 'dark', LOGO_WIDTH).clearSpace;

export interface AuthLayoutProps {
  title?: string;
  subtitle?: string;
  /** Marks the screen as an error state. */
  icon?: IconType;
  /** `false` hides the back button; a route is the fallback for deep links. */
  back?: boolean | Href;
  onBack?: () => void;
  /** Tighter spacing for longer forms. */
  compact?: boolean;
  /** Links shown below the form. */
  footer?: ReactNode;
  children?: ReactNode;
}

/** Frame for the sign-in and account screens. */
export default function AuthLayout({ title, subtitle, icon, back = '/', onBack, compact = false, footer, children }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const wide = useWindowDimensions().width > Layout.formWidth;
  const [artHeight, setArtHeight] = useState(0);
  return (
    <Screen
      header={back === false ? 'none' : 'large'}
      back={back}
      onBack={onBack}
      keyboard
      maxWidth={Layout.formWidth}
      contentStyle={styles.content}
      hero={
        <View style={[styles.hero, compact && styles.heroCompact, back === false && styles.heroTop]}>
          <Reveal distance={8}>
            <BrandLogo width={LOGO_WIDTH} style={{ alignSelf: 'flex-start', marginLeft: -logoClear }} />
          </Reveal>
          {title ? (
            <Reveal index={1} style={[styles.heading, compact && styles.headingCompact]}>
              {icon ? (
                <View style={styles.icon}>
                  <IconTile icon={icon} tone="loss" size={56} />
                </View>
              ) : null}
              <Text variant={compact ? 'h2' : 'h1'} weight="extrabold">
                {title}
              </Text>
              {subtitle ? <Text tone="muted">{subtitle}</Text> : null}
            </Reveal>
          ) : null}
        </View>
      }
    >
      <Reveal index={2} style={[styles.body, compact && styles.bodyCompact]}>
        {children}
      </Reveal>
      {footer ? (
        <Reveal index={3} style={styles.footer}>
          {footer}
        </Reveal>
      ) : null}
      <View
        style={[styles.art, { minHeight: insets.bottom + Space.xxxl }]}
        pointerEvents="none"
        onLayout={(e) => setArtHeight(e.nativeEvent.layout.height)}
      >
        {artHeight >= MIN_ART_HEIGHT && (
          <>
            <ShieldContour centerX={0.5} centerY={1} innerSize={120} spacing={52} strokeWidth={1.2} maxRings={8} opacityRange={[0.7, 0.2]} reveal />
            <Fade direction="up" start={0.3} />
            {wide && (
              <>
                <Fade direction="left" start={0.75} />
                <Fade direction="right" start={0.75} />
              </>
            )}
          </>
        )}
      </View>
    </Screen>
  );
}

/** Form-level failure, such as rejected credentials or a lost connection. */
export function FormError({ message, errorKey = 0 }: { message?: string | null; errorKey?: number }) {
  const shake = useShake(message ? `${errorKey}:${message}` : null);

  useEffect(() => {
    if (message) haptic('error');
  }, [message, errorKey]);

  if (!message) return null;
  return (
    <Animated.View style={[styles.error, shake]}>
      <FieldError message={message} />
    </Animated.View>
  );
}

/** Text link, optionally led by a short prompt. */
export function AuthLink({
  prompt,
  label,
  onPress,
  disabled,
  style,
}: {
  prompt?: string;
  label: string;
  onPress: () => void;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <Row justify="center" wrap gap={6} style={style}>
      {prompt ? (
        <Text variant="bodySmall" tone="muted">
          {prompt}
        </Text>
      ) : null}
      <PressableScale
        onPress={onPress}
        disabled={disabled}
        accessibilityRole="link"
        accessibilityLabel={label}
        accessibilityState={{ disabled: Boolean(disabled) }}
        hitSlop={8}
        style={[styles.link, disabled && styles.disabled]}
      >
        <Text variant="label" tone="brand">
          {label}
        </Text>
      </PressableScale>
    </Row>
  );
}

/** Confirmation shown in place of a form once it has been submitted. */
export function AuthSuccess({
  title,
  message,
  actionLabel,
  onAction,
}: {
  title: string;
  message: string;
  actionLabel: string;
  onAction: () => void;
}) {
  return (
    <AuthLayout onBack={onAction}>
      <View style={styles.success} accessibilityLiveRegion="polite">
        <View style={styles.check}>
          <DrawnCheck size={64} />
        </View>
        <View style={styles.successCopy}>
          <Text variant="h1">{title}</Text>
          <Text tone="muted">{message}</Text>
        </View>
        <Button label={actionLabel} size="lg" fullWidth onPress={onAction} style={styles.successAction} />
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, paddingTop: 0, paddingBottom: 0 },
  hero: { paddingTop: Space.sm, paddingBottom: Space.md },
  heroCompact: { paddingTop: 0, paddingBottom: 0 },
  heroTop: { paddingTop: Space.xxl },
  heading: { gap: Space.sm, marginTop: Space.lg },
  headingCompact: { gap: Space.xs, marginTop: Space.sm },
  icon: { marginTop: Space.lg, marginBottom: Space.sm },
  body: { gap: Space.lg },
  bodyCompact: { gap: Space.md },
  footer: { alignItems: 'center' },
  art: { flexGrow: 1, marginHorizontal: -Layout.gutter, overflow: 'hidden' },
  error: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: withAlpha(Colors.loss, 0.3),
    backgroundColor: Colors.lossMuted,
  },
  link: { minHeight: 36, justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  success: { gap: Space.xl, paddingTop: Space.xxxl },
  check: { width: 96, height: 96, borderRadius: 48, backgroundColor: Colors.gainMuted, alignItems: 'center', justifyContent: 'center' },
  successCopy: { gap: Space.sm },
  successAction: { marginTop: Space.sm },
});
