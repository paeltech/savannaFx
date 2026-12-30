import { useState } from 'react';
import { Pressable, type PressableProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { haptic, type HapticKind } from './haptics';
import { MotionValues, spring } from './tokens';
import { useReduceMotion } from './useMotion';

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export interface PressableScaleProps extends Omit<PressableProps, 'style'> {
  style?: StyleProp<ViewStyle>;
  /** Scale while pressed. */
  scaleTo?: number;
  feedback?: HapticKind;
}

/** Pressable that springs down on touch. The base for every tappable control. */
export default function PressableScale({
  style,
  scaleTo = MotionValues.pressScale,
  feedback = 'none',
  onPress,
  onPressIn,
  onPressOut,
  accessibilityRole = 'button',
  ...rest
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const reduce = useReduceMotion();
  const [pressed, setPressed] = useState(false);
  const animated = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  return (
    <AnimatedPressable
      accessibilityRole={accessibilityRole}
      {...rest}
      onPressIn={(e) => {
        if (reduce) setPressed(true);
        else scale.value = spring(scaleTo, 'press');
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        scale.value = reduce ? 1 : spring(1, 'press');
        onPressOut?.(e);
      }}
      onPress={
        onPress
          ? (e) => {
              haptic(feedback);
              onPress(e);
            }
          : onPress
      }
      style={[style, animated, pressed && { opacity: 0.7 }]}
    />
  );
}
