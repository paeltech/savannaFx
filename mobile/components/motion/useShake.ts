import { useEffect } from 'react';
import { useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { useReduceMotion } from './useMotion';

/** Animated style that shakes horizontally whenever `trigger` changes to a truthy value. */
export function useShake(trigger: unknown) {
  const reduce = useReduceMotion();
  const x = useSharedValue(0);

  useEffect(() => {
    if (!trigger || reduce) return;
    const step = { duration: 60 };
    x.value = withSequence(withTiming(-6, step), withTiming(6, step), withTiming(-4, step), withTiming(4, step), withTiming(0, step));
  }, [trigger, reduce, x]);

  return useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
}
