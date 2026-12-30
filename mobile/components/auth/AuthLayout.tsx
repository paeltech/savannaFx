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
import { Button, Fade, FieldError, goBack, IconButton, Layout, Radius, Row, Space, Text, type IconType } from '../ui';
import AuthBackdrop from './AuthBackdrop';
import { dockInset, RevealFieldContext } from './useAuthForm';

const GUTTER = Space.xxl;
/** Room kept below a focused field for its hint or error. */
const FIELD_CLEARANCE = 56;
const BAR_HEIGHT = 64;
/** Padding above and below the form inside its sheet. */
const SHEET_TOP = 28;
const SHEET_BOTTOM = Space.md;
const SHEET_RADIUS = 32;
const LOGO_MIN = 100;
const LOGO_MAX = 210;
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

/** Frame for the sign-in and account screens. */
export default function AuthLayout({ title, subtitle, back = '/', onBack, step, contentKey, centered = false, action, secondary, children }: AuthLayoutProps) {
  const insets = useSafeAreaInsets();
  const [keyboard, keyboardNow] = useKeyboardVisible();
  const { height: windowHeight } = useWindowDimensions();
  // Resting sizes, held while the keyboard is open so the logo returns unchanged.
  const [room, setRoom] = useState(windowHeight - insets.top - insets.bottom - BAR_HEIGHT - 140);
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
  const free = Math.floor(room - formHeight - SHEET_TOP - SHEET_BOTTOM - 1) - 1;
  const fits = free / LOGO_BOX;
  // On short screens the logo gives way so the fields stay in view.
  const logoWidth = branded && fits >= LOGO_MIN ? Math.round(Math.min(LOGO_MAX, windowHeight * 0.24, fits)) : 0;
  const top = insets.top + BAR_HEIGHT;

  const showSecondary = Boolean(secondary) && !keyboard;
  // Text links carry their own padding.
  const bottom = keyboard ? Space.md : dockInset(insets.bottom) - (showSecondary ? Space.sm : 0);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <AuthBackdrop
        focusY={logoWidth > 0 ? top + free / 2 : centered ? windowHeight * 0.4 : top}
        focusWidth={logoWidth}
        horizon={logoWidth > 0 ? top + free : centered ? windowHeight : top}
        quiet={centered}
      />
      {centered && <Fade start={0.6} />}
      <View style={styles.bar}>
        {back === false ? (
          logoWidth > 0 && !keyboard ? null : <BrandLogo variant="standalone" width={30} style={styles.mark} />
        ) : (
          <IconButton icon={ArrowLeft} label="Back" style={styles.back} onPress={onBack ?? (() => goBack(typeof back === 'boolean' ? '/' : back))} />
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
            contentContainerStyle={[styles.content, centered ? [styles.column, styles.centered] : logoWidth === 0 && styles.plain]}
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
              {logoWidth > 0 ? <AuthBrand width={logoWidth} height={free} collapsed={keyboard} /> : null}
              <View style={branded && styles.sheet}>
                {branded && (
                  <View pointerEvents="none" style={styles.sheen}>
                    <Fade color={Palette.copper} direction="up" from={0} to={0.16} />
                  </View>
                )}
                <View key={contentKey} style={[styles.stack, branded && styles.column]} onLayout={(e) => setFormHeight(e.nativeEvent.layout.height)}>
                  {title ? (
                    <Reveal distance={10} style={styles.heading}>
                      <Text variant="h1" align="center" maxFontSizeMultiplier={1.4}>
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
              </View>
            </RevealFieldContext.Provider>
          </ScrollView>
        </View>
        {action || secondary ? (
          <View style={branded && styles.dockBase}>
            <View style={[styles.column, styles.dock, { paddingBottom: bottom }]}>
              {action}
              {showSecondary ? secondary : null}
            </View>
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
  );
}

/** Stacked logo filling the space above a form. Folds away while typing. */
function AuthBrand({ width, height, collapsed }: { width: number; height: number; collapsed: boolean }) {
  const reduce = useReduceMotion();
  const open = useSharedValue(collapsed ? 0 : 1);
  useEffect(() => {
    const to = collapsed ? 0 : 1;
    open.value = reduce ? to : tween(to, 'base', 'standard');
  }, [collapsed, reduce, open]);

  const frame = useAnimatedStyle(() => ({ height: Space.sm + (height - Space.sm) * open.value, opacity: open.value }));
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
      <Animated.View style={mark}>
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
      <Text variant="caption" weight="bold" tabular>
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

/** Outcome screen: a mark, a short message and one docked action. */
export function AuthStatus({
  icon: Icon,
  title,
  message,
  actionLabel,
  onAction,
  secondary,
}: {
  /** Error icon. Omit for a success check. */
  icon?: IconType;
  title: string;
  message: ReactNode;
  actionLabel: string;
  onAction: () => void;
  secondary?: ReactNode;
}) {
  return (
    <AuthLayout back={false} centered action={<Button label={actionLabel} size="lg" fullWidth onPress={onAction} />} secondary={secondary}>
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
  bar: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', height: BAR_HEIGHT, paddingHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  mark: { marginLeft: -8 },
  back: { backgroundColor: withAlpha(Palette.obsidian, 0.5), borderColor: withAlpha(Palette.softWhite, 0.2) },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: withAlpha(Palette.obsidian, 0.4), overflow: 'hidden' },
  trackFill: { height: 4, borderRadius: 2, backgroundColor: Colors.foreground },
  content: { flexGrow: 1 },
  column: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', paddingHorizontal: GUTTER },
  plain: { paddingTop: Space.sm },
  sheet: {
    flexGrow: 1,
    paddingTop: SHEET_TOP,
    paddingBottom: SHEET_BOTTOM,
    backgroundColor: Colors.background,
    borderTopLeftRadius: SHEET_RADIUS,
    borderTopRightRadius: SHEET_RADIUS,
    borderTopWidth: 1,
    borderColor: withAlpha(Palette.copperLight, 0.45),
  },
  sheen: { position: 'absolute', top: 0, left: 0, right: 0, height: 140, borderTopLeftRadius: SHEET_RADIUS, borderTopRightRadius: SHEET_RADIUS, overflow: 'hidden' },
  brand: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  centered: { justifyContent: 'center', paddingTop: Space.lg, paddingBottom: Space.huge },
  stack: { gap: Space.xxl },
  heading: { gap: Space.sm },
  body: { gap: Space.md },
  dockBase: { backgroundColor: Colors.background },
  dock: { paddingTop: Space.md, gap: Space.sm },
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
  status: { alignItems: 'center', gap: Space.xxl },
  badge: { width: 96, height: 96, borderRadius: 48, alignItems: 'center', justifyContent: 'center' },
  statusCopy: { gap: Space.sm, alignItems: 'center' },
});
