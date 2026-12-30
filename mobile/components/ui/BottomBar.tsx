import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Colors } from '../../constants/Colors';
import PressableScale from '../motion/PressableScale';
import { Durations, spring, tween } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import { switchTab, TABS, type Tab } from './navigation';
import Text from './Text';
import { Layout, Radius } from './theme';

const PILL = 56;

/** Total height the bar covers, including the bottom safe area. */
export function useBottomBarHeight() {
  const insets = useSafeAreaInsets();
  return Layout.tabBarHeight + Math.max(insets.bottom, 8);
}

function TabItem({ tab, active, onPress }: { tab: Tab; active: boolean; onPress: () => void }) {
  const reduce = useReduceMotion();
  const on = useSharedValue(active ? 1 : 0);
  const pop = useSharedValue(1);
  const Icon = tab.icon;

  useEffect(() => {
    const to = active ? 1 : 0;
    if (reduce) {
      on.value = to;
      return;
    }
    if (active && on.value < 0.5) pop.value = withSequence(withTiming(1.18, { duration: Durations.instant }), spring(1, 'bouncy'));
    on.value = spring(to, 'snappy');
  }, [active, reduce, on, pop]);

  const icon = useAnimatedStyle(() => ({ transform: [{ translateY: -1 * on.value }, { scale: pop.value }] }));
  const lit = useAnimatedStyle(() => ({ opacity: on.value }));

  return (
    <PressableScale accessibilityRole="tab" accessibilityLabel={tab.label} accessibilityState={{ selected: active }} aria-selected={active} feedback="select" scaleTo={0.92} onPress={onPress} style={styles.item}>
      <Animated.View style={[styles.icon, icon]}>
        <Icon size={22} color={Colors.foregroundSubtle} strokeWidth={1.7} />
        <Animated.View style={[StyleSheet.absoluteFill, styles.center, lit]}>
          <Icon size={22} color={Colors.primary} strokeWidth={2.2} />
        </Animated.View>
      </Animated.View>
      <Text variant="caption" weight={active ? 'bold' : 'regular'} tone={active ? 'brand' : 'subtle'} numberOfLines={1} maxFontSizeMultiplier={1.2}>
        {tab.label}
      </Text>
    </PressableScale>
  );
}

/** Persistent bottom navigation laid over the root stack. */
export default function BottomBar({ stack, children }: { stack: string[]; children: ReactNode }) {
  const reduce = useReduceMotion();
  const height = useBottomBarHeight();
  const [width, setWidth] = useState(0);
  const [keyboard, setKeyboard] = useState(false);
  const index = TABS.findIndex((t) => t.name === stack[stack.length - 1]);
  const visible = index >= 0 && !keyboard;
  const slot = width / TABS.length;
  const x = useSharedValue(0);
  const shown = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const a = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  useEffect(() => {
    shown.value = reduce ? (visible ? 1 : 0) : tween(visible ? 1 : 0, 'base', visible ? 'enter' : 'exit');
  }, [visible, reduce, shown]);

  useEffect(() => {
    if (index < 0 || !slot) return;
    const to = index * slot + (slot - PILL) / 2;
    x.value = reduce || shown.value < 0.5 ? to : spring(to, 'snappy');
  }, [index, slot, reduce, x, shown]);

  const bar = useAnimatedStyle(() => ({ opacity: shown.value, transform: [{ translateY: (1 - shown.value) * height }] }));
  const pill = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));

  return (
    <View style={styles.root}>
      {children}
      <Animated.View
        pointerEvents={visible ? 'auto' : 'none'}
        aria-hidden={!visible}
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
        style={[styles.bar, { height }, bar, !visible && Platform.OS === 'web' && styles.hidden]}
      >
        <View style={styles.row} accessibilityRole="tablist" onLayout={(e) => setWidth(e.nativeEvent.layout.width)}>
          {width > 0 && <Animated.View pointerEvents="none" style={[styles.pill, pill]} />}
          {TABS.map((tab, i) => (
            <TabItem key={tab.name} tab={tab} active={i === index} onPress={() => switchTab(tab, stack)} />
          ))}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  bar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Colors.background,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    alignItems: 'center',
  },
  hidden: { display: 'none' },
  row: { flexDirection: 'row', width: '100%', maxWidth: Layout.maxWidth, height: Layout.tabBarHeight },
  pill: { position: 'absolute', top: 8, left: 0, width: PILL, height: 32, borderRadius: Radius.pill, backgroundColor: Colors.primaryMuted },
  item: { flex: 1, alignItems: 'center', paddingTop: 8, gap: 2 },
  icon: { width: PILL, height: 32, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', justifyContent: 'center' },
});
