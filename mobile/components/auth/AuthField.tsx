import { useCallback, useContext, useEffect, useRef, useState, type Ref } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps, type TextStyle } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { CircleCheck, Eye, EyeOff } from 'lucide-react-native';
import { Colors, Palette, withAlpha } from '../../constants/Colors';
import { Fonts } from '../../constants/Typography';
import { tween } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import { useShake } from '../motion/useShake';
import { FieldError } from '../ui/Input';
import Text from '../ui/Text';
import { Radius, Space, Spacing } from '../ui/theme';
import { RevealFieldContext } from './useAuthForm';

export interface AuthFieldProps extends Omit<TextInputProps, 'style'> {
  ref?: Ref<TextInputInstance>;
  label: string;
  hint?: string;
  error?: string | null;
  errorKey?: number;
  /** Shows a confirmation tick. */
  valid?: boolean;
}

const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

const FIELD_EDGE = withAlpha(Palette.copper, 0.3);

/** Filled text field whose label rises when the field is active. */
export default function AuthField({
  ref,
  label,
  hint,
  error,
  errorKey = 0,
  valid = false,
  value = '',
  placeholder,
  secureTextEntry,
  editable = true,
  onFocus,
  onBlur,
  ...rest
}: AuthFieldProps) {
  const reduce = useReduceMotion();
  const reveal = useContext(RevealFieldContext);
  const input = useRef<TextInputInstance | null>(null);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);

  const raised = focused || value.length > 0;
  const lift = useSharedValue(raised ? 1 : 0);
  const focus = useSharedValue(0);
  const shake = useShake(error && errorKey ? errorKey : null);

  useEffect(() => {
    const to = raised ? 1 : 0;
    lift.value = reduce ? to : tween(to, 'fast');
  }, [raised, reduce, lift]);

  useEffect(() => {
    const to = focused ? 1 : 0;
    focus.value = reduce ? to : tween(to, 'fast');
  }, [focused, reduce, focus]);

  const setRef = useCallback(
    (node: TextInputInstance | null) => {
      input.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  const hasError = Boolean(error);
  const frame = useAnimatedStyle(() => ({
    borderColor: hasError ? Colors.loss : interpolateColor(focus.value, [0, 1], [FIELD_EDGE, Colors.ring]),
    backgroundColor: interpolateColor(focus.value, [0, 1], [Colors.card, Colors.surfaceRaised]),
  }));
  const floating = useAnimatedStyle(() => ({
    transform: [{ translateY: interpolate(lift.value, [0, 1], [0, -11]) }, { scale: interpolate(lift.value, [0, 1], [1, 0.78]) }],
  }));

  return (
    <View style={styles.wrap}>
      <Animated.View style={[styles.field, !editable && styles.locked, frame, shake]}>
        <View style={styles.body}>
          <Animated.View pointerEvents="none" aria-hidden accessibilityElementsHidden importantForAccessibility="no-hide-descendants" style={[styles.label, floating]}>
            <Text numberOfLines={1} maxFontSizeMultiplier={1.3} tone={hasError ? 'loss' : focused ? 'brand' : 'muted'}>
              {label}
            </Text>
          </Animated.View>
          <TextInput
            importantForAutofill="yes"
            maxFontSizeMultiplier={1.3}
            {...rest}
            ref={setRef}
            value={value}
            placeholder={focused ? placeholder : undefined}
            accessibilityLabel={label}
            accessibilityHint={error ?? hint}
            aria-invalid={hasError}
            placeholderTextColor={Colors.foregroundSubtle}
            selectionColor={Colors.primary}
            cursorColor={Colors.primary}
            keyboardAppearance="dark"
            editable={editable}
            secureTextEntry={secureTextEntry && hidden}
            onFocus={(e) => {
              setFocused(true);
              reveal(input.current);
              onFocus?.(e);
            }}
            onBlur={(e) => {
              setFocused(false);
              onBlur?.(e);
            }}
            style={[styles.input, noOutline]}
          />
        </View>
        {secureTextEntry ? (
          <Pressable
            onPress={() => setHidden((h) => !h)}
            disabled={!editable}
            accessibilityRole="button"
            accessibilityLabel={hidden ? 'Show password' : 'Hide password'}
            style={styles.toggle}
          >
            {hidden ? <Eye size={20} color={Colors.mutedForeground} strokeWidth={1.8} /> : <EyeOff size={20} color={Colors.mutedForeground} strokeWidth={1.8} />}
          </Pressable>
        ) : valid && !hasError && !focused ? (
          <View style={styles.tick}>
            <CircleCheck size={20} color={Colors.gain} strokeWidth={1.8} />
          </View>
        ) : null}
      </Animated.View>
      {error ? (
        <View style={styles.note}>
          <FieldError message={error} />
        </View>
      ) : hint ? (
        <Text variant="caption" tone="subtle" style={styles.note}>
          {hint}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.related },
  field: { flexDirection: 'row', alignItems: 'center', minHeight: 60, borderRadius: Radius.lg, borderWidth: 1.5 },
  locked: { opacity: 0.6 },
  body: { flex: 1, minWidth: 0, alignSelf: 'stretch', justifyContent: 'center' },
  label: { position: 'absolute', left: Space.lg, right: Space.lg, transformOrigin: 'left center' },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: Space.lg,
    paddingTop: Space.xxl,
    paddingBottom: Space.sm,
    fontFamily: Fonts.regular,
    fontSize: 17,
    color: Colors.foreground,
  },
  toggle: { width: 52, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tick: { paddingRight: Space.lg },
  note: { paddingHorizontal: Space.xs },
});
