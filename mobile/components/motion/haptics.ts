import { Platform } from 'react-native';
import * as Haptics from 'expo-haptics';

export type HapticKind = 'select' | 'toggle' | 'press' | 'success' | 'error' | 'none';

const ignore = () => {};

/** Light haptic feedback. Does nothing on web or on devices without a haptic engine. */
export function haptic(kind: HapticKind) {
  if (kind === 'none' || Platform.OS === 'web') return;
  switch (kind) {
    case 'select':
      Haptics.selectionAsync().catch(ignore);
      break;
    case 'toggle':
    case 'press':
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(ignore);
      break;
    case 'success':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(ignore);
      break;
    case 'error':
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(ignore);
      break;
  }
}
