import { Easing, withSpring, withTiming, type AnimationCallback, type WithTimingConfig } from 'react-native-reanimated';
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

/** Timed animation using the shared duration and easing tokens. */
export function tween(to: number, duration: DurationName = 'base', easing: EasingName = 'standard', done?: AnimationCallback) {
  'worklet';
  return withTiming(to, timing(duration, easing), done);
}

/** Spring animation using the shared spring tokens. */
export function spring(to: number, name: SpringName = 'snappy', done?: AnimationCallback) {
  'worklet';
  return withSpring(to, Springs[name], done);
}
