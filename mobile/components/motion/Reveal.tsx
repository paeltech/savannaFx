import { useEffect, useState, type ReactNode } from 'react';
import { View, type StyleProp, type ViewProps, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import type { DurationName } from '../../constants/Motion';
import { MotionValues, tween } from './tokens';
import { useReduceMotion } from './useMotion';

/** Tighter than the website's stagger, so a screen settles quickly. */
const STEP = 30;
const MAX_ITEMS = 5;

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

function AnimatedReveal({ index = 0, delay = 0, distance = MotionValues.distanceSmall, duration = 'base', scale = false, style, ...rest }: RevealProps) {
  const reduce = useReduceMotion();
  const progress = useSharedValue(reduce ? 1 : 0);

  useEffect(() => {
    if (reduce) progress.value = 1;
    else progress.value = withDelay(delay + Math.max(index, 0) * STEP, tween(1, duration, 'enter'));
    // Entrance plays once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: scale
      ? [{ translateY: (1 - progress.value) * distance }, { scale: MotionValues.enterScale + (1 - MotionValues.enterScale) * progress.value }]
      : [{ translateY: (1 - progress.value) * distance }],
  }));

  return <Animated.View style={[style, animated]} {...rest} />;
}

/** Fades and lifts content into place once, on mount. */
export default function Reveal(props: RevealProps) {
  const reduce = useReduceMotion();
  // Fixed at mount, so a later change never remounts the content.
  const [still] = useState(() => reduce || (props.index ?? 0) >= MAX_ITEMS);
  if (!still) return <AnimatedReveal {...props} />;
  const { index, delay, distance, duration, scale, ...rest } = props;
  return <View {...rest} />;
}
