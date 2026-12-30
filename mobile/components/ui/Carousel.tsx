import { useRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type ScrollViewInstance, type ViewStyle } from 'react-native';
import Animated, { Extrapolation, interpolate, interpolateColor, useAnimatedScrollHandler, useAnimatedStyle, useSharedValue, type SharedValue } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { Colors } from '../../constants/Colors';
import { haptic } from '../motion/haptics';
import { useReduceMotion } from '../motion/useMotion';
import { Layout, Spacing } from './theme';

const GAP = Spacing.item;
const webSnap = Platform.OS === 'web' ? ({ scrollSnapType: 'x mandatory', scrollPaddingLeft: Layout.gutter } as unknown as ViewStyle) : null;
const webItem = Platform.OS === 'web' ? ({ scrollSnapAlign: 'start' } as unknown as ViewStyle) : null;

function Slide({ index, step, x, width, still, children }: { index: number; step: number; x: SharedValue<number>; width: number; still: boolean; children: ReactNode }) {
  const style = useAnimatedStyle(() => {
    if (still) return { opacity: 1, transform: [{ scale: 1 }] };
    const d = Math.abs(x.value - index * step);
    return {
      opacity: interpolate(d, [0, step], [1, 0.7], Extrapolation.CLAMP),
      transform: [{ scale: interpolate(d, [0, step], [1, 0.96], Extrapolation.CLAMP) }],
    };
  });
  return <Animated.View style={[{ width }, webItem, style]}>{children}</Animated.View>;
}

function Dot({ index, step, x, onPress }: { index: number; step: number; x: SharedValue<number>; onPress: () => void }) {
  const idle = Colors.borderStrong;
  const active = Colors.primary;
  const style = useAnimatedStyle(() => {
    const t = interpolate(Math.abs(x.value - index * step), [0, step], [1, 0], Extrapolation.CLAMP);
    return { width: 6 + t * 14, backgroundColor: interpolateColor(t, [0, 1], [idle, active]) };
  });
  return (
    <Pressable onPress={onPress} hitSlop={6} accessibilityRole="button" accessibilityLabel={`Go to item ${index + 1}`}>
      <Animated.View style={[styles.dot, style]} />
    </Pressable>
  );
}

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
  const available = Math.min(window.width, Layout.maxWidth) - Layout.gutter * 2;
  const width = data.length === 1 ? available : Math.round(available * itemRatio);
  const step = width + GAP;
  const x = useSharedValue(0);
  const current = useSharedValue(0);
  const ref = useRef<ScrollViewInstance>(null);
  const count = data.length;


  const onScroll = useAnimatedScrollHandler((e) => {
    x.value = e.contentOffset.x;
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
        style={[styles.scroller, webSnap]}
        contentContainerStyle={[styles.content, { paddingRight: Layout.gutter + (available - width) }]}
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
            <Dot key={keyExtractor(item, i)} index={i} step={step} x={x} onPress={() => ref.current?.scrollTo({ x: i * step, animated: !reduce })} />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.item },
  scroller: { marginHorizontal: -Layout.gutter, flexGrow: 0 },
  content: { paddingLeft: Layout.gutter, gap: GAP },
  dots: { flexDirection: 'row', gap: Spacing.related, alignItems: 'center' },
  dot: { height: 6, borderRadius: 3 },
});
