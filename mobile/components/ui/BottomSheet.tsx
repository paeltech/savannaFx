import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { interpolate, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { X } from 'lucide-react-native';
import { Colors, withAlpha } from '../../constants/Colors';
import { Springs } from '../../constants/Motion';
import { tween } from '../motion/tokens';
import { useReduceMotion } from '../motion/useMotion';
import { IconButton } from './Button';
import Text from './Text';
import { Layout, Radius, Space } from './theme';

export interface BottomSheetProps {
  visible: boolean;
  onClose: () => void;
  title?: string;
  children?: ReactNode;
  /** Pinned under the scrolling content. */
  footer?: ReactNode;
}

/** Sheet that slides up from the bottom. Drag the handle down or tap outside to close. */
export default function BottomSheet({ visible, onClose, title, children, footer }: BottomSheetProps) {
  const reduce = useReduceMotion();
  const insets = useSafeAreaInsets();
  const { height } = useWindowDimensions();
  const [mounted, setMounted] = useState(visible);
  const [sheetHeight, setSheetHeight] = useState(height);
  const y = useSharedValue(height);

  useEffect(() => {
    if (visible) setMounted(true);
  }, [visible]);

  useEffect(() => {
    if (!mounted) return;
    if (visible) {
      y.value = reduce ? 0 : withSpring(0, { ...Springs.gentle, overshootClamping: true });
    } else if (reduce) {
      y.value = height;
      setMounted(false);
    } else {
      y.value = tween(height, 'base', 'exit', (done) => {
        if (done) scheduleOnRN(setMounted, false);
      });
    }
  }, [visible, mounted, reduce, height, y]);

  const pan = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY(8)
        .failOffsetX([-20, 20])
        .onUpdate((e) => {
          y.value = Math.max(0, e.translationY);
        })
        .onEnd((e) => {
          if (e.translationY > Math.min(140, sheetHeight * 0.35) || e.velocityY > 800) scheduleOnRN(onClose);
          else y.value = withSpring(0, Springs.snappy);
        }),
    [onClose, sheetHeight, y],
  );

  const sheet = useAnimatedStyle(() => ({ transform: [{ translateY: y.value }] }));
  const backdrop = useAnimatedStyle(() => ({ opacity: interpolate(y.value, [0, sheetHeight], [1, 0], 'clamp') }));

  if (!mounted) return null;

  return (
    <Modal transparent visible animationType="none" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <GestureHandlerRootView style={styles.fill}>
        <KeyboardAvoidingView style={styles.root} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, backdrop]}>
            <Pressable style={styles.fill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Dismiss" />
          </Animated.View>
          <Animated.View accessibilityViewIsModal onLayout={(e) => setSheetHeight(e.nativeEvent.layout.height)} style={[styles.sheet, { maxHeight: height - insets.top - Space.xxxl, paddingBottom: Math.max(insets.bottom, Space.lg) }, sheet]}>
            <GestureDetector gesture={pan}>
              <View style={styles.grab} testID="sheet-handle">
                <View style={styles.handle} />
                <View style={styles.head}>
                  <Text variant="h3" style={styles.fill}>
                    {title ?? ''}
                  </Text>
                  <IconButton icon={X} label="Close" size={36} onPress={onClose} style={{ backgroundColor: Colors.surfaceRaised }} />
                </View>
              </View>
            </GestureDetector>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled" bounces={false}>
              {children}
            </ScrollView>
            {footer && <View style={styles.footer}>{footer}</View>}
          </Animated.View>
        </KeyboardAvoidingView>
      </GestureHandlerRootView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  root: { flex: 1, justifyContent: 'flex-end' },
  backdrop: { backgroundColor: withAlpha(Colors.background, 0.75) },
  sheet: {
    width: '100%',
    maxWidth: Layout.maxWidth,
    alignSelf: 'center',
    backgroundColor: Colors.card,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: Colors.border,
  },
  grab: { paddingHorizontal: Layout.gutter, paddingTop: Space.md, paddingBottom: Space.md, gap: Space.md },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: Colors.borderStrong },
  head: { flexDirection: 'row', alignItems: 'center', gap: Space.md },
  scroll: { flexGrow: 0 },
  content: { paddingHorizontal: Layout.gutter, paddingBottom: Space.sm, gap: Space.lg },
  footer: { paddingHorizontal: Layout.gutter, paddingTop: Space.md, gap: Space.sm },
});
