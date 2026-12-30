import { directionLabel, isPendingOrder } from "@shared/utils/signal-setup";
import supabase from "@/integrations/supabase/client";
import { Signal, CalendarDays, Megaphone, Settings, Lightbulb } from "lucide-react";
import { analysisHref, eventHref, formatDate, signalHref, tipHref } from "./dashboard";

export type NotificationType = 'signal' | 'event' | 'announcement' | 'system' | 'tip';

export interface NotificationData {
  notification_type: NotificationType;
  title: string;
  message: string;
  action_url?: string;
  metadata?: Record<string, any>;
}

export interface Notification extends NotificationData {
  id: string;
  user_id: string;
  read: boolean;
  deleted: boolean;
  created_at: string;
  read_at: string | null;
  deleted_at: string | null;
}

/**
 * Create a notification for a single user
 */
export async function createNotificationForUser(
  userId: string,
  notificationData: NotificationData
) {
  const { data, error } = await supabase
    .from("notifications")
    .insert({
      user_id: userId,
      ...notificationData,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Create notifications for multiple users (bulk insert)
 */
export async function createNotificationForUsers(
  userIds: string[],
  notificationData: NotificationData
) {
  const notifications = userIds.map((userId) => ({
    user_id: userId,
    ...notificationData,
  }));

  const { data, error } = await supabase
    .from("notifications")
    .insert(notifications)
    .select();

  if (error) throw error;
  return data;
}

/**
 * Get icon component for notification type
 */
export function getNotificationIcon(type: NotificationType) {
  switch (type) {
    case 'signal':
      return Signal;
    case 'event':
      return CalendarDays;
    case 'announcement':
      return Megaphone;
    case 'system':
      return Settings;
    case 'tip':
      return Lightbulb;
    default:
      return Settings;
  }
}

/**
 * Get notification type color. The icon identifies the type, so only signals take the accent.
 */
export function getNotificationColor(type: NotificationType): string {
  return type === 'signal' ? 'text-primary' : 'text-foreground-secondary';
}

/**
 * Format relative time (e.g., "5m ago", "2h ago", "3d ago")
 */
export function formatRelativeTime(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return 'Just now';
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes}m ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours}h ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays}d ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks}w ago`;
  }

  return date.toLocaleDateString();
}

/**
 * Format notification message for signal
 */
export function formatSignalNotification(signal: {
  title: string;
  trading_pair: string;
  signal_type: string;
  entry_price: string;
  order_type?: string | null;
}) {
  const direction = directionLabel(signal.signal_type, signal.order_type);
  const order = isPendingOrder(signal.order_type) ? direction : `${direction} entry`;
  return {
    title: `New signal: ${signal.trading_pair}`,
    message: `${signal.title}. ${order} at ${signal.entry_price}.`,
  };
}

/**
 * Format notification message for event
 */
export function formatEventNotification(event: {
  title: string;
  event_type: string;
  start_date: string;
}) {
  return {
    title: `New event: ${event.title}`,
    message: `${event.event_type} event starting ${formatDate(event.start_date)}.`,
  };
}

const mobileSections = new Map([
  ["signals", "/dashboard/signals"],
  ["events", "/dashboard/events"],
  ["analysis", "/dashboard/trade-analysis"],
  ["tips", "/dashboard/tips"],
]);

/** Maps a stored link, including mobile-style paths, onto a web route. */
function resolveActionUrl(url: string | null | undefined) {
  const value = url?.trim();
  if (!value) return null;
  let path = value;
  if (/^https?:\/\//i.test(value)) {
    try {
      const parsed = new URL(value);
      if (parsed.origin !== window.location.origin) return null;
      path = `${parsed.pathname}${parsed.search}`;
    } catch {
      return null;
    }
  }
  if (!path.startsWith("/") || path.startsWith("//")) return null;
  const match = path.match(/^\/([a-z-]+)(.*)$/);
  const section = match && mobileSections.get(match[1]);
  if (!section) return path;
  return match[1] === "tips" ? section : `${section}${match[2]}`;
}

/**
 * Where a notification leads. Database triggers store only metadata, and
 * admin-created signal notifications link to the list, so metadata wins.
 */
export function getNotificationHref(notification: Pick<NotificationData, "notification_type" | "action_url" | "metadata">) {
  const meta = notification.metadata && typeof notification.metadata === "object" ? notification.metadata : {};
  const id = (key: string) => (typeof meta[key] === "string" && meta[key] ? (meta[key] as string) : null);

  if (id("analysis_id")) return analysisHref(id("analysis_id"));
  if (id("signal_id")) return signalHref(id("signal_id"));
  if (id("event_id")) return eventHref(id("event_id"));
  if (id("tip_id")) return tipHref(id("tip_id"));

  const stored = resolveActionUrl(notification.action_url);
  if (stored) return stored;
  if (notification.notification_type === "signal") return "/dashboard/signals";
  if (notification.notification_type === "event") return "/dashboard/events";
  if (notification.notification_type === "tip") return tipHref();
  return null;
}
