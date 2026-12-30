import { forwardRef, useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, View, type StyleProp, type TextInputInstance, type TextInputProps, type TextStyle, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { CircleAlert, Eye, EyeOff } from 'lucide-react-native';
import { Fonts, tabularNums } from '../../constants/Typography';
import { useShake } from '../motion/useShake';
import { tween } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import Text from './Text';
import { Radius, Space, Spacing, useTheme, type IconType } from './theme';

export interface InputProps extends Omit<TextInputProps, 'style'> {
  label?: string;
  hint?: string;
  /** Shows the message and shakes the field. */
  error?: string | null;
  /** Change to shake again for the same error. */
  errorKey?: number;
  icon?: IconType;
  /** Content at the right end, e.g. a unit. */
  right?: ReactNode;
  tabular?: boolean;
  style?: StyleProp<ViewStyle>;
  inputStyle?: StyleProp<TextStyle>;
}

const noOutline = Platform.OS === 'web' ? ({ outlineStyle: 'none' } as unknown as TextStyle) : null;

const Input = forwardRef<TextInputInstance, InputProps>(function Input(
  { label, hint, error, errorKey = 0, icon: Icon, right, tabular, style, inputStyle, secureTextEntry, multiline, onFocus, onBlur, editable = true, ...rest },
  ref,
) {
  const c = useTheme();
  const reduce = useReduceMotion();
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(true);
  const focus = useSharedValue(0);
  const shake = useShake(error ? `${errorKey}:${error}` : null);

  useEffect(() => {
    const to = focused ? 1 : 0;
    focus.value = reduce ? to : tween(to, 'fast');
  }, [focused, reduce, focus]);

  const idle = c.border;
  const active = c.ring;
  const hasError = Boolean(error);
  const lossColor = c.loss;
  const border = useAnimatedStyle(() => ({
    borderColor: hasError ? lossColor : interpolateColor(focus.value, [0, 1], [idle, active]),
  }));

  return (
    <View style={[styles.wrap, style]}>
      {label && (
        <Text variant="label" tone={focused ? 'brand' : 'secondary'}>
          {label}
        </Text>
      )}
      <Animated.View style={[styles.field, { backgroundColor: c.card }, multiline && styles.multiline, !editable && { opacity: 0.6 }, border, shake]}>
        {Icon && <Icon size={18} color={focused ? c.primary : c.foregroundSubtle} strokeWidth={1.8} />}
        <TextInput
          ref={ref}
          accessibilityLabel={label ?? rest.placeholder}
          placeholderTextColor={c.foregroundSubtle}
          selectionColor={c.primary}
          cursorColor={c.primary}
          keyboardAppearance="dark"
          {...rest}
          editable={editable}
          multiline={multiline}
          secureTextEntry={secureTextEntry && hidden}
          onFocus={(e) => {
            setFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            onBlur?.(e);
          }}
          style={[styles.input, { color: c.foreground }, multiline && styles.inputMultiline, tabular && tabularNums, noOutline, inputStyle]}
        />
        {secureTextEntry && (
          <Pressable onPress={() => setHidden((h) => !h)} hitSlop={10} accessibilityRole="button" accessibilityLabel={hidden ? 'Show password' : 'Hide password'}>
            {hidden ? <Eye size={18} color={c.foregroundSubtle} /> : <EyeOff size={18} color={c.foregroundSubtle} />}
          </Pressable>
        )}
        {typeof right === 'string' ? (
          <Text variant="bodySmall" tone="subtle">
            {right}
          </Text>
        ) : (
          right
        )}
      </Animated.View>
      {error ? <FieldError message={error} /> : hint ? <Text variant="caption" tone="subtle">{hint}</Text> : null}
    </View>
  );
});

export default Input;

export function FieldError({ message }: { message: string }) {
  const c = useTheme();
  return (
    <View style={styles.error} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <CircleAlert size={14} color={c.loss} strokeWidth={2} style={{ marginTop: 3 }} />
      <Text variant="bodySmall" tone="loss" style={{ flex: 1 }}>
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.related },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.item,
    minHeight: 52,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  multiline: { alignItems: 'flex-start', paddingVertical: Space.md },
  input: { flex: 1, minWidth: 0, fontFamily: Fonts.regular, fontSize: 16, paddingVertical: Space.md },
  inputMultiline: { minHeight: 110, paddingVertical: 0, textAlignVertical: 'top', lineHeight: 22 },
  error: { flexDirection: 'row', gap: Spacing.tight, alignItems: 'flex-start' },
});
