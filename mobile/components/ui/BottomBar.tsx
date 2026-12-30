import { useEffect, useState, type ReactNode } from 'react';
import { Keyboard, Platform, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { interpolate, interpolateColor, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { requireOptionalNativeModule } from 'expo';
import { BlurView } from 'expo-blur';
import { Colors, Palette, withAlpha } from '../../constants/Colors';
import PressableScale from '../motion/PressableScale';
import { Durations, spring, tween } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import { switchTab, TABS, type Tab } from './navigation';
import Text from './Text';
import { Layout, Radius, Space } from './theme';
import { useBottomBarHeight, useBottomBarOffset } from './useBottomBarHeight';

const MAX_WIDTH = 420;
const PAD = 6;
const BORDER = 1;
const ITEM_HEIGHT = Layout.tabBarHeight - 2 * (PAD + BORDER);
const ICON = 22;
const GAP = 8;
const ACTIVE_MAX = 132;
const IDLE_MIN = 40;
// Computed here because withAlpha cannot run inside a worklet on the UI thread.
const IDLE_FILL = withAlpha(Colors.primary, 0);

/**
 * Real blur on iOS and web. Android keeps a denser translucent fill, as does
 * an iOS development build made before expo-blur was added.
 */
const BLUR = Platform.OS === 'web' || (Platform.OS === 'ios' && requireOptionalNativeModule('ExpoBlur') != null);

interface TabItemProps {
  tab: Tab;
  active: boolean;
  idleWidth: number;
  activeWidth: number;
  animate: boolean;
  onPress: () => void;
}

function TabItem({ tab, active, idleWidth, activeWidth, animate, onPress }: TabItemProps) {
  const on = useSharedValue(active ? 1 : 0);
  const pop = useSharedValue(1);
  const Icon = tab.icon;
  const [textWidth, setTextWidth] = useState(0);

  useEffect(() => {
    const to = active ? 1 : 0;
    if (!animate) {
      on.value = to;
      return;
    }
    if (active && on.value < 0.5) pop.value = withSequence(withTiming(1.15, { duration: Durations.instant }), spring(1, 'bouncy'));
    // Every item shares one curve, so the widths always add up to the bar.
    on.value = tween(to, 'slow', 'enter');
  }, [active, animate, on, pop]);

  const labelMax = Math.max(0, activeWidth - ICON - GAP - 2 * Space.md);
  const labelWidth = Math.min(labelMax, textWidth || labelMax);

  const item = useAnimatedStyle(() => ({
    width: idleWidth + (activeWidth - idleWidth) * on.value,
    backgroundColor: interpolateColor(on.value, [0, 1], [IDLE_FILL, Colors.primary]),
  }));
  const icon = useAnimatedStyle(() => ({ transform: [{ scale: pop.value }] }));
  const lit = useAnimatedStyle(() => ({ opacity: on.value }));
  const dim = useAnimatedStyle(() => ({ opacity: 1 - on.value }));
  const label = useAnimatedStyle(() => ({
    width: (labelWidth + GAP) * on.value,
    opacity: interpolate(on.value, [0.4, 1], [0, 1], 'clamp'),
  }));

  return (
    <Animated.View style={[styles.item, item]}>
      <PressableScale
        accessibilityRole="tab"
        accessibilityLabel={tab.label}
        accessibilityState={{ selected: active }}
        aria-selected={active}
        feedback="select"
        scaleTo={0.92}
        onPress={onPress}
        style={styles.press}
      >
        <Animated.View style={[styles.icon, icon]}>
          <Animated.View style={dim}>
            <Icon size={ICON} color={Colors.foreground} strokeWidth={1.8} />
          </Animated.View>
          <Animated.View style={[StyleSheet.absoluteFill, lit]}>
            <Icon size={ICON} color={Colors.primaryForeground} strokeWidth={2.2} />
          </Animated.View>
        </Animated.View>
        <Animated.View style={[styles.label, label]} aria-hidden>
          <View style={{ width: labelMax + GAP, paddingLeft: GAP, alignItems: 'flex-start' }}>
            <Text
              variant="label"
              tone="onBrand"
              numberOfLines={1}
              maxFontSizeMultiplier={1.15}
              onLayout={(e) => setTextWidth(Math.ceil(e.nativeEvent.layout.width))}
            >
              {tab.label}
            </Text>
          </View>
        </Animated.View>
      </PressableScale>
    </Animated.View>
  );
}

/** Floating bottom navigation laid over the root stack. */
export default function BottomBar({ stack, children }: { stack: string[]; children: ReactNode }) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { width: windowWidth } = useWindowDimensions();
  const height = useBottomBarHeight();
  const offset = useBottomBarOffset();
  const [keyboard, setKeyboard] = useState(false);
  const index = TABS.findIndex((t) => t.name === stack[stack.length - 1]);
  const visible = index >= 0 && !keyboard;
  // Holds the selection while the bar slides away.
  const [selected, setSelected] = useState(Math.max(index, 0));
  if (index >= 0 && index !== selected) setSelected(index);
  const shown = useSharedValue(visible ? 1 : 0);

  const available = windowWidth - insets.left - insets.right;
  const width = Math.min(MAX_WIDTH, available - 2 * (available < 360 ? Space.md : Space.lg));
  const inner = width - 2 * (PAD + BORDER);
  const others = TABS.length - 1;
  const activeWidth = Math.min(ACTIVE_MAX, inner - others * IDLE_MIN);
  const idleWidth = (inner - activeWidth) / others;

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

  // Slides without fading: partial opacity disables blur on iOS.
  const bar = useAnimatedStyle(() => ({ transform: [{ translateY: (1 - shown.value) * (height + Space.xxl) }] }));

  return (
    <View style={styles.root}>
      {children}
      <Animated.View
        pointerEvents={visible ? 'box-none' : 'none'}
        aria-hidden={!visible}
        accessibilityElementsHidden={!visible}
        importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
        style={[styles.dock, { bottom: offset, left: insets.left, right: insets.right }, bar, !visible && Platform.OS === 'web' && styles.hidden]}
      >
        <View style={[styles.bar, { width }]}>
          <View pointerEvents="none" style={styles.glass}>
            {BLUR && <BlurView tint="dark" intensity={45} style={StyleSheet.absoluteFill} />}
            <View style={[StyleSheet.absoluteFill, BLUR ? styles.tint : styles.tintSolid]} />
          </View>
          <View style={styles.row} accessibilityRole="tablist">
            {TABS.map((tab, i) => (
              <TabItem
                key={tab.name}
                tab={tab}
                active={i === selected}
                idleWidth={idleWidth}
                activeWidth={activeWidth}
                animate={!reduce}
                onPress={() => switchTab(tab, stack)}
              />
            ))}
          </View>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.background },
  dock: { position: 'absolute', alignItems: 'center' },
  hidden: { display: 'none' },
  bar: {
    height: Layout.tabBarHeight,
    padding: PAD,
    borderRadius: Radius.pill,
    borderWidth: BORDER,
    borderColor: withAlpha(Palette.copper, 0.28),
    boxShadow: '0px 10px 28px rgba(0, 0, 0, 0.55)',
  },
  glass: { ...StyleSheet.absoluteFill, borderRadius: Radius.pill, overflow: 'hidden' },
  tint: { backgroundColor: withAlpha(Palette.charcoal, 0.5) },
  tintSolid: { backgroundColor: withAlpha(Colors.surfaceRaised, 0.94) },
  row: { flexDirection: 'row' },
  item: { height: ITEM_HEIGHT, borderRadius: Radius.pill, overflow: 'hidden' },
  press: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  icon: { width: ICON, height: ICON },
  label: { overflow: 'hidden' },
});
