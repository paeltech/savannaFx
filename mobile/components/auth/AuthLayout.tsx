import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
  type StyleProp,
  type TextInputInstance,
  type ViewInstance,
  type ViewStyle,
} from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { Href } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { getLogoLayout } from '../../../shared/brand/logo';
import { Colors, Palette, withAlpha } from '../../constants/Colors';
import BrandLogo from '../brand/BrandLogo';
import { DrawnCheck, haptic, PressableScale, Reveal, tween, useReduceMotion, useShake } from '../motion';
import { Button, dockInset, FieldError, goBack, gutterFor, IconButton, Layout, Radius, Row, Space, Spacing, Text, type IconType } from '../ui';
import AuthBackdrop from './AuthBackdrop';
import { RevealFieldContext } from './useAuthForm';

/** Room kept below a focused field for its hint or error. */
const FIELD_CLEARANCE = 56;
const LOGO_MIN = 96;
const LOGO_MAX = 136;
/** Height of the stacked logo with its clear space, per unit of width. */
const LOGO_BOX = (() => {
  const { height, clearSpace } = getLogoLayout('stacked', 'dark', 100);
  return (height + 2 * clearSpace) / 100;
})();

function useKeyboardVisible() {
  const [visible, setVisible] = useState(() => Platform.OS !== 'web' && Keyboard.isVisible());
  // Layout events can arrive before the state above has rendered.
  const current = useRef(visible);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const set = (value: boolean) => {
      current.current = value;
      setVisible(value);
    };
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => set(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => set(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return [visible, current] as const;
}

export interface AuthLayoutProps {
  title?: string;
  subtitle?: ReactNode;
  /** `false` shows the brand mark in place of the back button; a route is the fallback for deep links. */
  back?: boolean | Href;
  onBack?: () => void;
  /** Position in a multi-step flow, counted from 1. */
  step?: { current: number; total: number };
  /** Changing this replays the entrance of the content. */
  contentKey?: string;
  /** Centres the content vertically, for status screens. */
  centered?: boolean;
  /** Primary action, docked at the bottom and above the keyboard. */
  action?: ReactNode;
  /** Secondary action below the primary one. Hidden while the keyboard is open. */
  secondary?: ReactNode;
  children?: ReactNode;
}

/** Shrinks a long heading so it holds one line on narrow phones. */
function fitTitle(title: string, width: number) {
  const size = Math.floor(width / (title.length * 0.52));
  return size < 32 ? { fontSize: Math.max(24, size), lineHeight: Math.max(24, size) + 6 } : undefined;
}

/** Frame for the sign-in and account screens. */
export default function AuthLayout({ title, subtitle, back = '/', onBack, step, contentKey, centered = false, action, secondary, children }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const [keyboard, keyboardNow] = useKeyboardVisible();
  const { height: windowHeight, width: windowWidth } = useWindowDimensions();
  const gutter = gutterFor(windowWidth);
  const inset = { paddingHorizontal: gutter };
  // Resting sizes, held while the keyboard is open so the logo returns unchanged.
  const [room, setRoom] = useState(windowHeight - insets.top - insets.bottom - Layout.headerHeight - 140);
  const [formHeight, setFormHeight] = useState(280);
  const scroll = useRef<ScrollViewInstance>(null);
  const viewport = useRef<ViewInstance>(null);
  const offset = useRef(0);
  const focused = useRef<TextInputInstance | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const keepVisible = useCallback(() => {
    const input = focused.current;
    if (!input?.isFocused()) return;
    viewport.current?.measureInWindow((_x, top, _w, height) => {
      input.measureInWindow((_ix, y, _iw, h) => {
        const below = y + h + FIELD_CLEARANCE - (top + height);
        const above = top + Space.md - y;
        if (below > 0) scroll.current?.scrollTo({ y: offset.current + Math.max(0, Math.min(below, -above)), animated: true });
        else if (above > 0) scroll.current?.scrollTo({ y: Math.max(0, offset.current - above), animated: true });
      });
    });
  }, []);

  const schedule = useCallback(() => {
    if (Platform.OS === 'web') return;
    clearTimeout(timer.current);
    timer.current = setTimeout(keepVisible, 120);
  }, [keepVisible]);

  const reveal = useCallback(
    (input: TextInputInstance | null) => {
      focused.current = input;
      schedule();
    },
    [schedule],
  );

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    scroll.current?.scrollTo({ y: 0, animated: false });
  }, [contentKey]);

  const branded = !centered;
  // A pixel of slack keeps rounding from making the content scroll.
  const free = Math.floor(room - formHeight - Space.sm) - 1;
  const fits = free / LOGO_BOX;
  // On short screens the logo gives way so the fields stay in view.
  const logoWidth = branded && fits >= LOGO_MIN ? Math.round(Math.min(LOGO_MAX, windowHeight * 0.18, fits)) : 0;
  // The logo sits a little below centre, nearer the form it introduces.
  const drop = logoWidth > 0 ? Math.max(0, Math.floor((free - logoWidth * LOGO_BOX) * 0.25)) : 0;
  const top = insets.top + Layout.headerHeight;
  const centerY = logoWidth > 0 ? top + (free + drop) / 2 : centered ? windowHeight * 0.3 : top;
  const horizon = logoWidth > 0 ? top + free : top;
  const washEnd = logoWidth > 0 ? horizon + 180 : centered ? windowHeight * 0.65 : top + 240;

  const showSecondary = Boolean(secondary) && !keyboard;
  // Text links carry their own padding.
  const bottom = keyboard ? Space.md : Math.max(Space.sm, dockInset(insets.bottom) - (showSecondary ? Space.sm : 0));

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <AuthBackdrop centerY={centerY} logoWidth={keyboard ? 0 : logoWidth} horizon={horizon} end={washEnd} />
      <View style={[styles.bar, inset]}>
        {back === false ? (
          logoWidth > 0 && !keyboard ? null : <BrandLogo variant="standalone" width={30} style={styles.mark} />
        ) : (
          <IconButton icon={ArrowLeft} label="Back" onPress={onBack ?? (() => goBack(typeof back === 'boolean' ? '/' : back))} />
        )}
        {step ? <StepProgress {...step} /> : null}
      </View>
      {/* Edge-to-edge Android needs avoidance too. */}
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <View
          ref={viewport}
          collapsable={false}
          style={styles.fill}
          onLayout={(e) => {
            if (!keyboardNow.current) setRoom(e.nativeEvent.layout.height);
            schedule();
          }}
        >
          <ScrollView
            ref={scroll}
            style={styles.fill}
            contentContainerStyle={[styles.content, inset, centered ? styles.centered : logoWidth === 0 && styles.plain]}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === 'ios' ? 'interactive' : 'on-drag'}
            showsVerticalScrollIndicator={false}
            alwaysBounceVertical={false}
            scrollEventThrottle={16}
            onScroll={(e) => {
              offset.current = e.nativeEvent.contentOffset.y;
            }}
            onContentSizeChange={schedule}
          >
            <RevealFieldContext.Provider value={reveal}>
              {logoWidth > 0 ? <AuthBrand width={logoWidth} height={free} drop={drop} collapsed={keyboard} /> : null}
              <View key={contentKey} style={styles.stack} onLayout={(e) => setFormHeight(e.nativeEvent.layout.height)}>
                {title ? (
                  <Reveal distance={10} style={styles.heading}>
                    <Text variant="h1" align="center" maxFontSizeMultiplier={1.4} style={fitTitle(title, Math.min(windowWidth, Layout.formWidth) - 2 * gutter)}>
                      {title}
                    </Text>
                    {subtitle ? (
                      <Text tone="muted" align="center">
                        {subtitle}
                      </Text>
                    ) : null}
                  </Reveal>
                ) : null}
                {children ? (
                  <Reveal index={1} distance={10} style={styles.body}>
                    {children}
                  </Reveal>
                ) : null}
              </View>
            </RevealFieldContext.Provider>
          </ScrollView>
        </View>
        {action || secondary ? (
          <View style={[styles.dock, inset, { paddingBottom: bottom }]}>
            {action}
            {showSecondary ? secondary : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Stacked logo filling the space above a form. Folds away while typing. */
function AuthBrand({ width, height, drop, collapsed }: { width: number; height: number; drop: number; collapsed: boolean }) {
  const reduce = useReduceMotion();
  const open = useSharedValue(collapsed ? 0 : 1);
  useEffect(() => {
    const to = collapsed ? 0 : 1;
    open.value = reduce ? to : tween(to, 'base', 'standard');
  }, [collapsed, reduce, open]);

  const frame = useAnimatedStyle(() => ({ height: Space.lg + (height - Space.lg) * open.value, opacity: open.value }));
  const mark = useAnimatedStyle(() => ({ transform: [{ scale: 0.85 + 0.15 * open.value }] }));

  return (
    <Animated.View
      testID="auth-brand"
      pointerEvents="none"
      style={[styles.brand, frame]}
      accessibilityElementsHidden={collapsed}
      importantForAccessibility={collapsed ? 'no-hide-descendants' : 'auto'}
      aria-hidden={collapsed}
    >
      <Animated.View style={[{ marginTop: drop }, mark]}>
        <Reveal distance={0} scale>
          <BrandLogo variant="stacked" width={width} />
        </Reveal>
      </Animated.View>
    </Animated.View>
  );
}

function StepProgress({ current, total }: { current: number; total: number }) {
  const reduce = useReduceMotion();
  const target = current / total;
  const progress = useSharedValue(reduce ? target : (current - 1) / total);
  useEffect(() => {
    progress.value = reduce ? target : tween(target, 'slow', 'enter');
  }, [target, reduce, progress]);
  const fill = useAnimatedStyle(() => ({ width: `${progress.value * 100}%` }));

  return (
    <View
      style={styles.progress}
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Step ${current} of ${total}`}
      accessibilityValue={{ min: 0, max: total, now: current }}
    >
      <View style={styles.track}>
        <Animated.View style={[styles.trackFill, fill]} />
      </View>
      <Text variant="caption" tabular>
        {current} of {total}
      </Text>
    </View>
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
    <Row justify="center" wrap style={style}>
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

/** Outcome screen: a mark, a short message and one docked action. */
export function AuthStatus({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  onBack,
  secondary,
}: {
  /** Error icon. Omit for a success check. */
  icon?: IconType;
  title: string;
  message: ReactNode;
  actionLabel: string;
  onAction: () => void;
  /** Defaults to the previous screen, or login after a deep link. */
  onBack?: () => void;
  secondary?: ReactNode;
}) {
  return (
    <AuthLayout back="/auth/login" onBack={onBack} centered action={<Button label={actionLabel} size="lg" fullWidth onPress={onAction} />} secondary={secondary}>
      <View style={styles.status} accessibilityLiveRegion="polite">
        <View style={[styles.badge, { backgroundColor: Icon ? Colors.lossMuted : Colors.gainMuted }]}>
          {Icon ? <Icon size={36} color={Colors.loss} strokeWidth={1.8} /> : <DrawnCheck size={60} />}
        </View>
        <View style={styles.statusCopy}>
          <Text variant="h1" align="center" maxFontSizeMultiplier={1.4}>
            {title}
          </Text>
          <Text tone="muted" align="center">
            {message}
          </Text>
        </View>
      </View>
    </AuthLayout>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  fill: { flex: 1 },
  bar: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', height: Layout.headerHeight, flexDirection: 'row', alignItems: 'center', gap: Spacing.item },
  mark: { marginLeft: -Space.sm },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Spacing.item },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: withAlpha(Palette.softWhite, 0.2), overflow: 'hidden' },
  trackFill: { height: 4, borderRadius: 2, backgroundColor: Colors.foreground },
  content: { flexGrow: 1, width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', paddingBottom: Space.sm },
  plain: { paddingTop: Space.lg },
  brand: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  centered: { justifyContent: 'center', paddingTop: Space.lg, paddingBottom: Space.xxxl },
  stack: { gap: Spacing.title },
  heading: { gap: Spacing.tight },
  body: { gap: Spacing.field },
  dock: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', paddingTop: Space.lg, gap: Spacing.related },
  error: {
    paddingHorizontal: Space.lg,
    paddingVertical: Space.md,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: withAlpha(Colors.loss, 0.3),
    backgroundColor: Colors.lossMuted,
  },
  link: { minHeight: 40, justifyContent: 'center' },
  disabled: { opacity: 0.45 },
  status: { alignItems: 'center', gap: Spacing.title },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  statusCopy: { gap: Spacing.related, alignItems: 'center' },
});
