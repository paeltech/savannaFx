import { queryOptions, useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect, useMemo } from "react";
import { queryClient } from "@/lib/query-client";
import supabase from "@/integrations/supabase/client";
import { useSupabaseSession } from "@/components/auth/SupabaseSessionProvider";
import { showSuccess, showError } from "@/utils/toast";
import { useAdmin } from "@/hooks/use-admin";
import { useSignalAccess } from "@/hooks/use-member-data";
import type { Notification } from "@/utils/notifications";

interface UseNotificationsOptions {
  limit?: number;
  offset?: number;
  type?: string;
  unreadOnly?: boolean;
}

export const notificationsQuery = (userId: string | undefined, options: UseNotificationsOptions = {}) => {
  const { limit = 10, offset = 0, type, unreadOnly = false } = options;
  return queryOptions<Notification[]>({
    queryKey: ["notifications", userId, limit, offset, type, unreadOnly],
    queryFn: async () => {
      if (!userId) throw new Error("Not authenticated");

      let query = supabase
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .eq("deleted", false)
        .order("created_at", { ascending: false })
        .range(offset, offset + limit - 1);

      if (type) {
        query = query.eq("notification_type", type);
      }

      if (unreadOnly) {
        query = query.eq("read", false);
      }

      const { data, error } = await query;

      if (error) throw error;
      return data as Notification[];
    },
  });
};

// Older notifications stay readable. Same cutoff as migration 20261230213000.
const GATED_FROM = Date.parse("2026-12-30T20:00:00Z");
const isSignalNotification = (n: Notification) =>
  (n.notification_type === "signal" || !!n.metadata?.signal_id) && !(Date.parse(n.created_at) < GATED_FROM);

/**
 * Hook to fetch user's notifications with pagination and filters
 */
export function useNotifications(options: UseNotificationsOptions = {}) {
  const { session } = useSupabaseSession();
  const query = useQuery({ ...notificationsQuery(session?.user?.id, options), enabled: !!session?.user?.id });
  const access = useSignalAccess();
  const { isAdmin, loading: checkingAdmin } = useAdmin();
  const canSeeSignals = isAdmin || !!access.data?.active;
  const hasSignals = !!query.data?.some(isSignalNotification);

  // The database withholds these. This covers anything cached before a pass ended.
  const data = useMemo(
    () =>
      canSeeSignals
        ? query.data
        : query.data?.map((n) =>
            isSignalNotification(n)
              ? { ...n, title: "New trading signal", message: "Pay to view this signal.", metadata: { signal_id: n.metadata?.signal_id } }
              : n,
          ),
    [query.data, canSeeSignals],
  );
  // Wait for the access check so paid titles are not masked by mistake.
  const isLoading = query.isLoading || (hasSignals && !canSeeSignals && (access.isLoading || checkingAdmin));
  return { data, isLoading, isError: query.isError, refetch: query.refetch };
}

export const unreadCountQuery = (userId: string | undefined) =>
  queryOptions<number>({
    queryKey: ["notifications-unread-count", userId],
    queryFn: async () => {
      if (!userId) throw new Error("Not authenticated");

      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("read", false)
        .eq("deleted", false);

      if (error) throw error;
      return count || 0;
    },
  });

type InsertListener = (notification: Notification) => void;

interface Feed {
  userId: string;
  users: number;
  listeners: Set<InsertListener>;
  close: () => void;
  timer?: ReturnType<typeof setTimeout>;
}

let feed: Feed | null = null;
let generation = 0;

/**
 * One realtime channel for all notification hooks. Each page mounts its own
 * layout, so the channel lingers briefly to survive moving between pages.
 */
function joinFeed(userId: string) {
  if (feed && feed.userId !== userId) {
    feed.close();
    feed = null;
  }
  if (!feed) {
    const listeners = new Set<InsertListener>();
    const channel = supabase
      .channel(`notifications-${++generation}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${userId}` },
        (payload) => {
          queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] });
          if (payload.eventType !== "INSERT") {
            // Changes from other devices show on the next visit.
            queryClient.invalidateQueries({ queryKey: ["notifications"], refetchType: "none" });
            return;
          }
          queryClient.invalidateQueries({ queryKey: ["notifications"] });
          // A signal arriving here means the user has access, perhaps bought on another device.
          const accessKey = ["signal-access-details", userId];
          if (isSignalNotification(payload.new as Notification) && !queryClient.getQueryData<{ active: boolean }>(accessKey)?.active) {
            queryClient.invalidateQueries({ queryKey: accessKey });
          }
          listeners.forEach((listener) => listener(payload.new as Notification));
        },
      )
      .subscribe();
    const created: Feed = {
      userId,
      users: 0,
      listeners,
      close: () => {
        clearTimeout(created.timer);
        supabase.removeChannel(channel);
      },
    };
    feed = created;
  }
  const joined = feed;
  clearTimeout(joined.timer);
  joined.users++;
  const leave = () => {
    if (--joined.users > 0 || feed !== joined) return;
    joined.timer = setTimeout(() => {
      joined.close();
      if (feed === joined) feed = null;
    }, 5000);
  };
  return { listeners: joined.listeners, leave };
}

/**
 * Hook to get unread notification count with real-time updates
 */
export function useUnreadCount() {
  const { session } = useSupabaseSession();
  const userId = session?.user?.id;
  const { data } = useQuery({ ...unreadCountQuery(userId), enabled: !!userId });

  useEffect(() => {
    if (!userId) return;
    return joinFeed(userId).leave;
  }, [userId]);

  return data ?? 0;
}

/**
 * Hook to mark a single notification as read
 */
export function useMarkAsRead() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", notificationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] });
    },
    onError: (error: Error) => {
      showError(error.message || "Failed to mark notification as read");
    },
  });
}

/**
 * Hook to mark all notifications as read
 */
export function useMarkAllAsRead() {
  const { session } = useSupabaseSession();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (!session?.user?.id) throw new Error("Not authenticated");

      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("user_id", session.user.id)
        .eq("read", false);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] });
      showSuccess("All notifications marked as read");
    },
    onError: (error: Error) => {
      showError(error.message || "Failed to mark all as read");
    },
  });
}

/**
 * Hook to delete a notification (soft delete)
 */
export function useDeleteNotification() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (notificationId: string) => {
      const { error } = await supabase
        .from("notifications")
        .update({ deleted: true })
        .eq("id", notificationId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      queryClient.invalidateQueries({ queryKey: ["notifications-unread-count"] });
      showSuccess("Notification deleted");
    },
    onError: (error: Error) => {
      showError(error.message || "Failed to delete notification");
    },
  });
}

/**
 * Hook to listen for new notifications in real-time
 */
export function useNotificationListener(onNewNotification?: (notification: Notification) => void) {
  const { session } = useSupabaseSession();
  const userId = session?.user?.id;

  useEffect(() => {
    if (!userId) return;
    const { listeners, leave } = joinFeed(userId);
    if (onNewNotification) listeners.add(onNewNotification);
    return () => {
      if (onNewNotification) listeners.delete(onNewNotification);
      leave();
    };
  }, [userId, onNewNotification]);
}
