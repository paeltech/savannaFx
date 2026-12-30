import { useEffect, useRef, useState } from 'react';
import { ScrollView, type ScrollViewInstance, StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import PressableScale from '../motion/PressableScale';
import { spring } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import Text from './Text';
import { Radius, Space, Spacing, useGutter, useTheme, type IconType } from './theme';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: IconType;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

export default function Chip({ label, selected = false, onPress, icon: Icon, disabled, style }: ChipProps) {
  const c = useTheme();
  const fg = selected ? c.primaryForeground : c.foregroundSecondary;
  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      feedback="select"
      scaleTo={0.94}
      accessibilityState={{ selected, disabled }}
      style={[styles.chip, { backgroundColor: selected ? c.primary : c.card, borderColor: selected ? c.primary : c.border }, disabled && { opacity: 0.5 }, style]}
    >
      {Icon && <Icon size={15} color={fg} strokeWidth={2} />}
      <Text variant="label" style={{ color: fg }} numberOfLines={1}>
        {label}
      </Text>
    </PressableScale>
  );
}

export interface Option<T extends string> {
  value: T;
  label: string;
}

type Box = { x: number; width: number };

/** Tracks option positions and slides one indicator between them. */
function useSlider(active: string) {
  const reduce = useReduceMotion();
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  const x = useSharedValue(0);
  const width = useSharedValue(0);
  const placed = useRef(false);
  const box = boxes[active];

  useEffect(() => {
    if (!box) return;
    if (!placed.current || reduce) {
      x.value = box.x;
      width.value = box.width;
      placed.current = true;
    } else {
      x.value = spring(box.x, 'snappy');
      width.value = spring(box.width, 'snappy');
    }
  }, [box, reduce, x, width]);

  const indicator = useAnimatedStyle(() => ({ width: width.value, transform: [{ translateX: x.value }] }));
  const measure = (key: string) => (e: LayoutChangeEvent) => {
    const { x: left, width: w } = e.nativeEvent.layout;
    setBoxes((prev) => (prev[key]?.x === left && prev[key]?.width === w ? prev : { ...prev, [key]: { x: left, width: w } }));
  };
  return { box, boxes, indicator, measure };
}

export interface SelectGroupProps<T extends string> {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
}

/** Horizontally scrolling filter chips with a sliding selection. */
export function ChipGroup<T extends string>({ options, value, onChange, style, bleed = true }: SelectGroupProps<T> & { bleed?: boolean }) {
  const c = useTheme();
  const { box, boxes, indicator, measure } = useSlider(value);
  const scroll = useRef<ScrollViewInstance>(null);
  const gutter = useGutter();

  useEffect(() => {
    if (box) scroll.current?.scrollTo({ x: Math.max(0, box.x - gutter), animated: true });
  }, [box, gutter]);

  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scroller, bleed && { marginHorizontal: -gutter }, style]}
      contentContainerStyle={bleed && { paddingHorizontal: gutter }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.row} accessibilityRole="tablist">
        {options.map((o) => {
          const b = boxes[o.value];
          return b ? <View key={o.value} pointerEvents="none" style={[styles.track, { left: b.x, width: b.width, backgroundColor: c.card, borderColor: c.border }]} /> : null;
        })}
        {box && <Animated.View pointerEvents="none" style={[styles.indicator, { backgroundColor: c.primary }, indicator]} />}
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <View key={o.value} onLayout={measure(o.value)}>
              <PressableScale accessibilityRole="tab" accessibilityState={{ selected }} aria-selected={selected} feedback="select" scaleTo={0.94} onPress={() => onChange(o.value)} style={[styles.chip, styles.clear]}>
                <Text variant="label" numberOfLines={1} style={{ color: selected ? c.primaryForeground : c.foregroundSecondary }}>
                  {o.label}
                </Text>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </ScrollView>
  );
}

/** Equal-width segmented control with a sliding indicator. */
export function SegmentedControl<T extends string>({ options, value, onChange, style }: SelectGroupProps<T>) {
  const c = useTheme();
  const { box, indicator, measure } = useSlider(value);
  return (
    <View accessibilityRole="tablist" style={[styles.segmented, { backgroundColor: c.card, borderColor: c.border }, style]}>
      <View style={styles.segments}>
        {box && <Animated.View pointerEvents="none" style={[styles.segmentIndicator, { backgroundColor: c.primary }, indicator]} />}
        {options.map((o) => {
          const selected = o.value === value;
          return (
            <View key={o.value} style={styles.segment} onLayout={measure(o.value)}>
              <PressableScale accessibilityRole="tab" accessibilityState={{ selected }} aria-selected={selected} feedback="select" scaleTo={0.95} onPress={() => onChange(o.value)} style={styles.segmentPress}>
                <Text variant="label" numberOfLines={1} style={{ color: selected ? c.primaryForeground : c.foregroundSecondary }}>
                  {o.label}
                </Text>
              </PressableScale>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.tight,
    minHeight: 38,
    paddingHorizontal: Space.lg,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  clear: { borderColor: 'transparent', backgroundColor: 'transparent' },
  scroller: { flexGrow: 0, flexShrink: 0 },
  row: { flexDirection: 'row', gap: Spacing.related },
  track: { position: 'absolute', top: 0, bottom: 0, borderRadius: Radius.pill, borderWidth: 1 },
  indicator: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: Radius.pill },
  segmented: { borderRadius: Radius.md, borderWidth: 1, padding: Space.xs },
  segments: { flexDirection: 'row' },
  segment: { flex: 1 },
  segmentPress: { minHeight: 38, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Space.sm },
  segmentIndicator: { position: 'absolute', left: 0, top: 0, bottom: 0, borderRadius: Radius.sm },
});
