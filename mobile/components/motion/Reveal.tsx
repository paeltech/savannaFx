import { useEffect, type ReactNode } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import type { DurationName } from '../../constants/Motion';
import { MotionValues, Stagger, staggerDelay, tween } from './tokens';
import { useReduceMotion } from './useMotion';

export interface RevealProps extends Omit<ViewProps, 'style'> {
  children?: ReactNode;
  /** Position in a list. Only the first items animate. */
  index?: number;
  /** Extra delay in ms. */
  delay?: number;
  distance?: number;
  duration?: DurationName;
  /** Start slightly scaled down. */
  scale?: boolean;
  style?: StyleProp<ViewStyle>;
}

/** Fades and lifts content into place once, on mount. */
export default function Reveal({ index = 0, delay = 0, distance = MotionValues.distance, duration = 'slow', scale = false, style, ...rest }: RevealProps) {
  const reduce = useReduceMotion();
  const skip = reduce || index >= Stagger.maxItems;
  const progress = useSharedValue(skip ? 1 : 0);

  useEffect(() => {
    if (skip) progress.value = 1;
    else progress.value = withDelay(delay + staggerDelay(index), tween(1, duration, 'enter'));
    // Entrance plays once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [skip]);

  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      { translateY: (1 - progress.value) * distance },
      { scale: scale ? MotionValues.enterScale + (1 - MotionValues.enterScale) * progress.value : 1 },
    ],
  }));

  if (index >= Stagger.maxItems) return <View style={style} {...rest} />;
  return <Animated.View style={[style, animated]} {...rest} />;
}
