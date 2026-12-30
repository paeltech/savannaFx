import { useEffect } from 'react';
import Animated, { useAnimatedProps, useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { Colors } from '../../constants/Colors';
import { haptic } from './haptics';
import { spring, tween } from './tokens';
import { useReduceMotion } from './useMotion';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);
const RING = 2 * Math.PI * 30;
const TICK = 36;

/** Confirmation mark: a ring and a checkmark that draw themselves. */
export default function DrawnCheck({ size = 88, color = Colors.gain }: { size?: number; color?: string }) {
  const reduce = useReduceMotion();
  const ring = useSharedValue(reduce ? 1 : 0);
  const tick = useSharedValue(reduce ? 1 : 0);
  const scale = useSharedValue(reduce ? 1 : 0.8);

  useEffect(() => {
    haptic('success');
    if (reduce) {
      ring.value = 1;
      tick.value = 1;
      scale.value = 1;
      return;
    }
    scale.value = spring(1, 'bouncy');
    ring.value = tween(1, 'slower', 'enter');
    tick.value = withDelay(280, tween(1, 'slow', 'enter'));
  }, [reduce, ring, tick, scale]);

  const ringProps = useAnimatedProps(() => ({ strokeDashoffset: RING * (1 - ring.value) }));
  const tickProps = useAnimatedProps(() => ({ strokeDashoffset: TICK * (1 - tick.value) }));
  const wrap = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <Animated.View style={[{ width: size, height: size }, wrap]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Svg width={size} height={size} viewBox="0 0 68 68" fill="none">
        <AnimatedCircle cx={34} cy={34} r={30} stroke={color} strokeWidth={3} strokeLinecap="round" strokeDasharray={`${RING} ${RING}`} rotation={-90} origin="34, 34" animatedProps={ringProps} />
        <AnimatedPath d="M22 35 L30.5 43.5 L47 26" stroke={color} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${TICK} ${TICK}`} animatedProps={tickProps} />
      </Svg>
    </Animated.View>
  );
}
