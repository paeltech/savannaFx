import { useEffect, useRef, type ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Durations, MotionValues, spring, tween } from './tokens';
import { useReduceMotion } from './useMotion';

/** Slides new content in whenever `swapKey` changes. Used for prices and labels. */
export function Swap({ swapKey, children, style }: { swapKey: string | number; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const progress = useSharedValue(1);
  const previous = useRef(swapKey);

  useEffect(() => {
    if (previous.current === swapKey) return;
    previous.current = swapKey;
    if (reduce) return;
    progress.value = 0;
    progress.value = tween(1, 'base', 'enter');
  }, [swapKey, reduce, progress]);

  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ translateY: (1 - progress.value) * MotionValues.distanceSmall }],
  }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}

/** Gives its content a small bounce whenever `trigger` changes to a truthy value. */
export function Bounce({ trigger, children, style }: { trigger: unknown; children: ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduce = useReduceMotion();
  const scale = useSharedValue(1);
  const previous = useRef(trigger);

  useEffect(() => {
    if (previous.current === trigger) return;
    previous.current = trigger;
    if (reduce || !trigger) return;
    scale.value = withSequence(withTiming(1.08, { duration: Durations.instant }), spring(1, 'bouncy'));
  }, [trigger, reduce, scale]);

  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));
  return <Animated.View style={[style, animated]}>{children}</Animated.View>;
}
