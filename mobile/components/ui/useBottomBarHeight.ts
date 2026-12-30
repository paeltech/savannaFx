import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Layout, Space } from './theme';

/** Gap between the floating bar and the bottom edge of the screen. */
export function useBottomBarOffset() {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, Space.lg);
}

/** Total height the bar covers, including the gap below it. */
export function useBottomBarHeight() {
  return Layout.tabBarHeight + useBottomBarOffset();
}
