import { Easing, withSpring, withTiming, type WithTimingConfig } from 'react-native-reanimated';
import { Durations, Easings, Springs, type DurationName, type EasingName, type SpringName } from '../../constants/Motion';

export { Durations, MotionValues, Stagger, staggerDelay } from '../../constants/Motion';

/** Shared easing curves, ready for Reanimated. */
export const Curves = {
  standard: Easing.bezier(...Easings.standard),
  enter: Easing.bezier(...Easings.enter),
  exit: Easing.bezier(...Easings.exit),
  inOut: Easing.bezier(...Easings.inOut),
  linear: Easing.linear,
};

export function timing(duration: DurationName = 'base', easing: EasingName = 'standard'): WithTimingConfig {
  'worklet';
  return { duration: Durations[duration], easing: Curves[easing] };
}

/**
 * Timed animation using the shared duration and easing tokens.
 * For a completion callback use `withTiming(to, timing(...), callback)`, so the
 * callback is compiled as a worklet.
 */
export function tween(to: number, duration: DurationName = 'base', easing: EasingName = 'standard') {
  'worklet';
  return withTiming(to, timing(duration, easing));
}

/** Spring animation using the shared spring tokens. For a completion callback use `withSpring`. */
export function spring(to: number, name: SpringName = 'snappy') {
  'worklet';
  return withSpring(to, Springs[name]);
}
