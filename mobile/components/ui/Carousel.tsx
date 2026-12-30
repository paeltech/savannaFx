import { memo, useCallback, useRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type ScrollViewInstance, type ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Colors } from '../../constants/Colors';
import { haptic } from '../motion/haptics';
import { useReduceMotion } from '../motion/useMotion';
import { gutterFor, Layout, Spacing } from './theme';

const GAP = Spacing.grid;
const DOT = 6;
const DOT_GROWTH = 14;
const DOT_COLORS = [Colors.borderStrong, Colors.primary];
const webSnap = (gutter: number) => (Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory', scrollPaddingLeft: gutter } as unknown as ViewStyle) : null);
const webItem = Platform.OS === 'web' ? ({ scrollSnapAlign: 'start' } as unknown as ViewStyle) : null;

const Slide = memo(function Slide({ index, step, x, width, still, children }: { index: number; step: number; x: SharedValue<number>; width: number; still: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    if (still) return { opacity: 1, transform: [{ scale: 1 }] };
    // Clamped first, so slides out of view produce identical values.
    const t = interpolate(Math.abs(x.value - index * step), [0, step], [0, 1], Extrapolation.CLAMP);
    return { opacity: 1 - 0.3 * t, transform: [{ scale: 1 - 0.04 * t }] };
  });
  return <Animated.View style={[{ width }, webItem, style]}>{children}</Animated.View>;
});

const Dot = memo(function Dot({ index, step, x, onSelect }: { index: number; step: number; x: SharedValue<number>; onSelect: (index: number) => void }) {
  const style = useAnimatedStyle(() => {
    const t = interpolate(Math.abs(x.value - index * step), [0, step], [1, 0], Extrapolation.CLAMP);
    return { width: DOT + DOT_GROWTH * t, backgroundColor: interpolateColor(t, [0, 1], DOT_COLORS) };
  });
  return (
    <Pressable onPress={() => onSelect(index)} hitSlop={8} accessibilityRole="button" accessibilityLabel={`Go to item ${index + 1}`}>
      <Animated.View style={[styles.dot, style]} />
    </Pressable>
  );
});

export interface CarouselProps<T> {
  data: readonly T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyExtractor: (item: T, index: number) => string;
  /** Share of the content width each item takes. */
  itemRatio?: number;
  label?: string;
}

/** Swipeable, snapping row of cards that bleeds to the screen edges. */
export default function Carousel<T>({ data, renderItem, keyExtractor, itemRatio = 0.82, label }: CarouselProps<T>) {
  const reduce = useReduceMotion();
  const window = useWindowDimensions();
  const gutter = gutterFor(window.width);
  const available = Math.min(window.width, Layout.maxWidth) - gutter * 2;
  const width = data.length === 1 ? available : Math.round(available * itemRatio);
  const step = width + GAP;
  const x = useSharedValue(0);
  const current = useSharedValue(0);
  const ref = useRef<ScrollViewInstance>(null);
  const count = data.length;

  const select = useCallback((i: number) => ref.current?.scrollTo({ x: i * step, animated: !reduce }), [step, reduce]);
  const onScroll = useAnimatedScrollHandler((e) => {
    // Past either end nothing moves, so overscroll skips the updates.
    x.value = Math.min((count - 1) * step, Math.max(0, e.contentOffset.x));
    const i = Math.min(count - 1, Math.max(0, Math.round(e.contentOffset.x / step)));
    if (i !== current.value) {
      current.value = i;
      scheduleOnRN(haptic, 'select');
    }
  });

  return (
    <View style={styles.wrap} accessibilityLabel={label}>
      <Animated.ScrollView
        ref={ref as never}
        horizontal
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsHorizontalScrollIndicator={false}
        snapToInterval={step}
        snapToAlignment="start"
        decelerationRate="fast"
        disableIntervalMomentum
        style={[styles.scroller, { marginHorizontal: -gutter }, webSnap(gutter)]}
        contentContainerStyle={[styles.content, { paddingLeft: gutter, paddingRight: gutter + (available - width) }]}
      >
        {data.map((item, i) => (
          <Slide key={keyExtractor(item, i)} index={i} step={step} x={x} width={width} still={reduce || count === 1}>
            {renderItem(item, i)}
          </Slide>
        ))}
      </Animated.ScrollView>
      {count > 1 && (
        <View style={styles.dots}>
          {data.map((item, i) => (
            <Dot key={keyExtractor(item, i)} index={i} step={step} x={x} onSelect={select} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.item },
  scroller: { flexGrow: 0 },
  content: { gap: GAP },
  dots: { flexDirection: 'row', gap: Spacing.related, alignItems: 'center' },
  dot: { height: DOT, borderRadius: DOT / 2 },
});
