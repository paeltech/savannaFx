import { useSyncExternalStore } from 'react';
import { Alert, Platform, type AlertButton } from 'react-native';
import { haptic } from '../motion/haptics';

export interface ToastMessage {
  id: number;
  message: string;
  tone: 'success' | 'error' | 'info';
}

let current: ToastMessage | null = null;
let nextId = 1;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function dismissToast() {
  clearTimeout(timer);
  current = null;
  emit();
}

/** Brief, non-blocking confirmation or error. */
export function toast(message: string, tone: ToastMessage['tone'] = 'success') {
  clearTimeout(timer);
  current = { id: nextId++, message, tone };
  if (tone !== 'info') haptic(tone);
  emit();
  timer = setTimeout(dismissToast, 3200);
}

export function useToast() {
  return useSyncExternalStore(subscribe, () => current, () => current);
}

/** `Alert.alert` that also works in the browser, where React Native ignores it. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[]) {
  if (Platform.OS !== 'web') {
    Alert.alert(title, message, buttons);
    return;
  }
  const text = message ? `${title}\n\n${message}` : title;
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const actions = buttons?.filter((b) => b !== cancel) ?? [];
  if (cancel && actions.length > 0) {
    if (window.confirm(text)) actions[actions.length - 1].onPress?.();
    else cancel.onPress?.();
    return;
  }
  window.alert(text);
  actions[0]?.onPress?.();
}
