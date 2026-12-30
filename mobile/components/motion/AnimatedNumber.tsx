import { useEffect, useRef, useState } from 'react';
import { Text, type TextProps } from 'react-native';
import { tabularNums } from '../../constants/Typography';
import { Durations } from './tokens';
import { useReduceMotion } from './useMotion';

/** Returns a number that eases toward `target`. */
export function useCountUp(target: number, duration: number = Durations.slower, from = 0): number {
  const reduce = useReduceMotion();
  const [value, setValue] = useState(reduce ? target : from);
  const current = useRef(value);

  useEffect(() => {
    if (reduce || !Number.isFinite(target)) {
      current.current = target;
      setValue(target);
      return;
    }
    const start = Number.isFinite(current.current) ? current.current : 0;
    if (start === target) return;
    const began = Date.now();
    let frame = requestAnimationFrame(function tick() {
      const t = Math.min(1, (Date.now() - began) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      current.current = t === 1 ? target : start + (target - start) * eased;
      setValue(current.current);
      if (t < 1) frame = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(frame);
  }, [target, duration, reduce]);

  return reduce ? target : value;
}

export interface AnimatedNumberProps extends TextProps {
  value: number;
  format?: (value: number) => string;
  duration?: number;
}

const defaultFormat = (v: number) => String(Math.round(v));

/** Text that counts to each new value. Screen readers get the final value. */
export default function AnimatedNumber({ value, format = defaultFormat, duration, style, ...rest }: AnimatedNumberProps) {
  const shown = useCountUp(value, duration);
  return (
    <Text accessibilityLabel={format(value)} {...rest} style={[style, tabularNums]}>
      {format(shown)}
    </Text>
  );
}
