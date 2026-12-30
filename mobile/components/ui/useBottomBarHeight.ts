import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Layout } from './theme';

/** Total height the bar covers, including the bottom safe area. */
export function useBottomBarHeight() {
  const insets = useSafeAreaInsets();
  return Layout.tabBarHeight + Math.max(insets.bottom, 8);
}
