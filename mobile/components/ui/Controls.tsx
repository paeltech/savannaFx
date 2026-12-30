import { useEffect, useState } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { interpolateColor, useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { Check, ChevronDown } from 'lucide-react-native';
import PressableScale from '../motion/PressableScale';
import { useShake } from '../motion/useShake';
import { spring } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import BottomSheet from './BottomSheet';
import type { Option } from './Chip';
import { FieldError } from './Input';
import Text from './Text';
import { Radius, Space, Spacing, useTheme } from './theme';

export interface ToggleProps {
  value: boolean;
  onChange: (value: boolean) => void;
  label: string;
  disabled?: boolean;
}

/** Animated on/off switch. */
export function Toggle({ value, onChange, label, disabled }: ToggleProps) {
  const c = useTheme();
  const reduce = useReduceMotion();
  const t = useSharedValue(value ? 1 : 0);
  useEffect(() => {
    const to = value ? 1 : 0;
    t.value = reduce ? to : spring(to, 'snappy');
  }, [value, reduce, t]);
  const off = c.borderStrong;
  const on = c.primary;
  const track = useAnimatedStyle(() => ({ backgroundColor: interpolateColor(t.value, [0, 1], [off, on]) }));
  const knob = useAnimatedStyle(() => ({ transform: [{ translateX: t.value * 20 }] }));
  return (
    <PressableScale accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} aria-checked={value} disabled={disabled} feedback="toggle" hitSlop={8} onPress={() => onChange(!value)} style={disabled && { opacity: 0.5 }}>
      <Animated.View style={[styles.track, track]}>
        <Animated.View style={[styles.knob, { backgroundColor: value ? c.primaryForeground : c.foreground }, knob]} />
      </Animated.View>
    </PressableScale>
  );
}

export interface SelectProps<T extends string> {
  label?: string;
  placeholder?: string;
  value: T | '';
  options: readonly Option<T>[];
  onChange: (value: T) => void;
  error?: string | null;
  errorKey?: number;
  style?: StyleProp<ViewStyle>;
}

/** Field that opens its options in a bottom sheet. */
export function Select<T extends string>({ label, placeholder = 'Select', value, options, onChange, error, errorKey = 0, style }: SelectProps<T>) {
  const c = useTheme();
  const [open, setOpen] = useState(false);
  const shake = useShake(error ? `${errorKey}:${error}` : null);
  const selected = options.find((o) => o.value === value);
  return (
    <View style={[styles.field, style]}>
      {label && (
        <Text variant="label" tone="secondary">
          {label}
        </Text>
      )}
      <Animated.View style={shake}>
        <PressableScale onPress={() => setOpen(true)} scaleTo={0.98} accessibilityLabel={`${label ?? placeholder}: ${selected?.label ?? placeholder}`} style={[styles.select, { backgroundColor: c.card, borderColor: error ? c.loss : c.border }]}>
          <Text tone={selected ? 'default' : 'subtle'} numberOfLines={1} style={{ flex: 1 }}>
            {selected?.label ?? placeholder}
          </Text>
          <ChevronDown size={18} color={c.foregroundSubtle} />
        </PressableScale>
      </Animated.View>
      {error ? <FieldError message={error} /> : null}
      <BottomSheet visible={open} onClose={() => setOpen(false)} title={label ?? placeholder}>
        <View style={{ gap: Spacing.tight }}>
          {options.map((o) => {
            const active = o.value === value;
            return (
              <PressableScale
                key={o.value}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                aria-checked={active}
                feedback="select"
                onPress={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
                style={[styles.option, active && { backgroundColor: c.primaryMuted }]}
              >
                <Text tone={active ? 'brand' : 'default'} weight={active ? 'bold' : 'regular'} style={{ flex: 1 }}>
                  {o.label}
                </Text>
                {active && <Check size={18} color={c.primary} />}
              </PressableScale>
            );
          })}
        </View>
      </BottomSheet>
    </View>
  );
}

const styles = StyleSheet.create({
  track: { width: 48, height: 28, borderRadius: 14, padding: 3 },
  knob: { width: 22, height: 22, borderRadius: 11 },
  field: { gap: Spacing.related },
  select: { flexDirection: 'row', alignItems: 'center', gap: Spacing.item, minHeight: 52, paddingHorizontal: Space.lg, borderRadius: Radius.md, borderWidth: 1 },
  option: { flexDirection: 'row', alignItems: 'center', minHeight: 48, paddingHorizontal: Space.md, borderRadius: Radius.md },
});
