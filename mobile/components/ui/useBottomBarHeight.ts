import { Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Layout } from './theme';

/**
 * Gap between the floating bar and the bottom edge of the screen. It matches
 * the gap at its sides and clears the iOS home indicator. Android's system
 * navigation can be taller, so the bar stays above it there.
 */
export function useBottomBarOffset() {
  const insets = useSafeAreaInsets();
  return Platform.OS === 'android' ? Math.max(insets.bottom, Layout.barInset) : Layout.barInset;
}

/** Total height the bar covers, including the gap below it. */
export function useBottomBarHeight() {
  return Layout.tabBarHeight + useBottomBarOffset();
}
