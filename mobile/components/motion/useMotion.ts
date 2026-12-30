import { useCallback, useContext, useEffect, useSyncExternalStore } from 'react';
import { AccessibilityInfo, AppState } from 'react-native';
import { NavigationContext } from '@react-navigation/native';
import { cancelAnimation, useReducedMotion, useSharedValue, withRepeat, withTiming, type SharedValue } from 'react-native-reanimated';
import { Curves, Durations } from './tokens';

type Store<T> = { get: () => T; set: (v: T) => void; subscribe: (l: () => void) => () => void };

function createStore<T>(initial: T): Store<T> {
  let value = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => value,
    set: (next) => {
      if (next === value) return;
      value = next;
      listeners.forEach((l) => l());
    },
    subscribe: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
}

const reduceStore = createStore<boolean | null>(null);
const activeStore = createStore(AppState.currentState !== 'background');

AccessibilityInfo.isReduceMotionEnabled().then(reduceStore.set, () => {});
AccessibilityInfo.addEventListener('reduceMotionChanged', reduceStore.set);
AppState.addEventListener('change', (state) => activeStore.set(state === 'active'));

/** Whether the system asks for reduced motion. Updates live. */
export function useReduceMotion(): boolean {
  const initial = useReducedMotion();
  const live = useSyncExternalStore(reduceStore.subscribe, reduceStore.get, reduceStore.get);
  return live ?? initial;
}

const alwaysFocused = () => true;

/** True while the screen is focused, the app is in the foreground and motion is allowed. */
export function useMotionActive(visible = true): boolean {
  const navigation = useContext(NavigationContext);
  const subscribe = useCallback(
    (cb: () => void) => {
      if (!navigation) return () => {};
      const offFocus = navigation.addListener('focus', cb);
      const offBlur = navigation.addListener('blur', cb);
      return () => {
        offFocus();
        offBlur();
      };
    },
    [navigation],
  );
  const focused = useSyncExternalStore(
    subscribe,
    navigation ? navigation.isFocused : alwaysFocused,
    alwaysFocused,
  );
  const foreground = useSyncExternalStore(activeStore.subscribe, activeStore.get, activeStore.get);
  const reduce = useReduceMotion();
  return visible && focused && foreground && !reduce;
}

/**
 * Looping 0→1 value for ambient motion. Pauses off screen and rests at 0
 * under reduced motion. `reverse` swings back and forth instead of restarting.
 */
export function useAmbientLoop({
  duration = Durations.ambient,
  reverse = true,
  visible = true,
}: { duration?: number; reverse?: boolean; visible?: boolean } = {}): SharedValue<number> {
  const active = useMotionActive(visible);
  const reduce = useReduceMotion();
  const value = useSharedValue(0);

  useEffect(() => {
    if (reduce) {
      cancelAnimation(value);
      value.value = 0;
      return;
    }
    if (!active) {
      cancelAnimation(value);
      return;
    }
    value.value = 0;
    value.value = withRepeat(
      withTiming(1, { duration, easing: reverse ? Curves.inOut : Curves.linear }),
      -1,
      reverse,
    );
    return () => cancelAnimation(value);
  }, [active, reduce, duration, reverse, value]);

  return value;
}
