import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withDelay } from 'react-native-reanimated';
import { Colors } from '../../constants/Colors';
import { tween } from './tokens';
import { useReduceMotion } from './useMotion';

export interface FillBarProps {
  /** 0 to 1. */
  value: number;
  color?: string;
  trackColor?: string;
  height?: number;
  delay?: number;
  style?: StyleProp<ViewStyle>;
}

/** Horizontal bar that fills to its value. */
export default function FillBar({ value, color = Colors.primary, trackColor = Colors.muted, height = 8, delay = 0, style }: FillBarProps) {
  const reduce = useReduceMotion();
  const target = Math.min(1, Math.max(0, Number.isFinite(value) ? value : 0));
  const fill = useSharedValue(reduce ? target : 0);

  useEffect(() => {
    fill.value = reduce ? target : withDelay(delay, tween(target, 'slower', 'enter'));
  }, [target, delay, reduce, fill]);

  const animated = useAnimatedStyle(() => ({ width: `${fill.value * 100}%` }));
  return (
    <View style={[styles.track, { height, borderRadius: height / 2, backgroundColor: trackColor }, style]}>
      <Animated.View style={[{ height, borderRadius: height / 2, backgroundColor: color }, animated]} />
    </View>
  );
}

const styles = StyleSheet.create({ track: { overflow: 'hidden', width: '100%' } });
