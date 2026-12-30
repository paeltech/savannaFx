import { useEffect, useState, type ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { tween } from './tokens';
import { useReduceMotion } from './useMotion';

/** Smoothly expands and collapses its content. */
export default function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  const reduce = useReduceMotion();
  const [height, setHeight] = useState(0);
  const progress = useSharedValue(open ? 1 : 0);

  useEffect(() => {
    const to = open ? 1 : 0;
    progress.value = reduce ? to : tween(to, 'base', 'standard');
  }, [open, reduce, progress]);

  const animated = useAnimatedStyle(() => ({
    height: height * progress.value,
    opacity: progress.value,
  }));

  return (
    <Animated.View
      style={[styles.clip, animated]}
      pointerEvents={open ? 'auto' : 'none'}
      accessibilityElementsHidden={!open}
      importantForAccessibility={open ? 'auto' : 'no-hide-descendants'}
      aria-hidden={!open}
    >
      <View style={styles.inner} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
        {children}
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  inner: { position: 'absolute', left: 0, right: 0, top: 0 },
});
