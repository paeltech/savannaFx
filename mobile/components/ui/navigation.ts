import { router, type Href } from 'expo-router';
import { ChartCandlestick, ChartLine, GraduationCap, House, UserRound } from 'lucide-react-native';
import type { IconType } from './theme';

export interface Tab {
  /** Route name inside the root stack. */
  name: string;
  href: Href;
  label: string;
  icon: IconType;
}

export const TABS: Tab[] = [
  { name: 'home', href: '/home', label: 'Home', icon: House },
  { name: 'signals', href: '/signals', label: 'Signals', icon: ChartCandlestick },
  { name: 'analysis/index', href: '/analysis', label: 'Analysis', icon: ChartLine },
  { name: 'academy', href: '/academy', label: 'Courses', icon: GraduationCap },
  { name: 'profile', href: '/profile', label: 'Profile', icon: UserRound },
];

/**
 * Switches tabs inside the single root stack. Home stays at the bottom so
 * Android back returns there, and other tabs replace one another.
 */
export function switchTab(target: Tab, stack: string[]) {
  const current = stack[stack.length - 1];
  if (current === target.name) return;
  if (stack.includes(target.name)) router.dismissTo(target.href);
  else if (current === 'home') router.push(target.href);
  else router.replace(target.href);
}

/** Goes back, or to a fallback when the screen was opened from a deep link. */
export function goBack(fallback: Href = '/home') {
  if (router.canGoBack()) router.back();
  else router.replace(fallback);
}

/** Opens the help form with the subject, and optionally the enquiry type, filled in. */
export function openEnquiry(subject: string, type?: 'course' | 'mentorship' | 'general' | 'signals' | 'billing' | 'partnership') {
  router.push({ pathname: '/help', params: type ? { subject, type } : { subject } });
}

/** Replaces the whole stack, e.g. when signing in or out. */
export function resetTo(href: Href) {
  if (router.canDismiss()) router.dismissAll();
  router.replace(href);
}
