import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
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
import { Colors, withAlpha } from '../../constants/Colors';
import BrandLogo from '../brand/BrandLogo';
import { DrawnCheck, haptic, PressableScale, Reveal, tween, useReduceMotion, useShake } from '../motion';
import { Button, FieldError, goBack, IconButton, Layout, Radius, Row, Space, Text, type IconType } from '../ui';
import { dockInset, RevealFieldContext } from './useAuthForm';

const GUTTER = Space.xxl;
/** Room kept below a focused field for its hint or error. */
const FIELD_CLEARANCE = 56;

function useKeyboardVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const ios = Platform.OS === 'ios';
    const show = Keyboard.addListener(ios ? 'keyboardWillShow' : 'keyboardDidShow', () => setVisible(true));
    const hide = Keyboard.addListener(ios ? 'keyboardWillHide' : 'keyboardDidHide', () => setVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  return visible;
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
  const keyboard = useKeyboardVisible();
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

  const showSecondary = Boolean(secondary) && !keyboard;
  // Text links carry their own padding.
  const bottom = keyboard ? Space.md : dockInset(insets.bottom) - (showSecondary ? Space.sm : 0);

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right }]}>
      <View style={styles.bar}>
        {back === false ? (
          <BrandLogo variant="standalone" width={30} style={styles.mark} />
        ) : (
          <IconButton icon={ArrowLeft} label="Back" onPress={onBack ?? (() => goBack(typeof back === 'boolean' ? '/' : back))} />
        )}
        {step ? <StepProgress {...step} /> : null}
      </View>
      {/* Edge-to-edge Android needs avoidance too. */}
      <KeyboardAvoidingView style={styles.fill} behavior="padding">
        <View ref={viewport} collapsable={false} style={styles.fill} onLayout={schedule}>
          <ScrollView
            ref={scroll}
            style={styles.fill}
            contentContainerStyle={[styles.content, centered && styles.centered]}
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
              <View key={contentKey} style={styles.stack}>
                {title ? (
                  <Reveal distance={10} style={styles.heading}>
                    <Text variant="h1" maxFontSizeMultiplier={1.4}>
                      {title}
                    </Text>
                    {subtitle ? <Text tone="muted">{subtitle}</Text> : null}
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
          <View style={[styles.dock, { paddingBottom: bottom }]}>
            {action}
            {showSecondary ? secondary : null}
          </View>
        ) : null}
      </KeyboardAvoidingView>
    </View>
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
      <Text variant="caption" tone="muted" tabular>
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
  bar: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', height: 64, paddingHorizontal: GUTTER, flexDirection: 'row', alignItems: 'center', gap: Space.lg },
  mark: { marginLeft: -8 },
  progress: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: Space.md },
  track: { flex: 1, height: 4, borderRadius: 2, backgroundColor: Colors.muted, overflow: 'hidden' },
  trackFill: { height: 4, borderRadius: 2, backgroundColor: Colors.primary },
  content: { flexGrow: 1, width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', paddingHorizontal: GUTTER, paddingTop: Space.lg, paddingBottom: Space.xxl },
  centered: { justifyContent: 'center', paddingBottom: Space.huge },
  stack: { gap: Space.xxl },
  heading: { gap: Space.sm },
  body: { gap: Space.md },
  dock: { width: '100%', maxWidth: Layout.formWidth, alignSelf: 'center', paddingHorizontal: GUTTER, paddingTop: Space.md, gap: Space.sm, backgroundColor: Colors.background },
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
