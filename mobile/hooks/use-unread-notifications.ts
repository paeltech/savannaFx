import { useCallback } from 'react';
import { useQuery } from '@tanstack/react-query';
import { queryClient, useLive } from '../lib/cache';
import { notificationsLive, unreadQuery, useUserId } from '../lib/queries';

/** One shared count and realtime channel for every mounted bell. */
export function useUnreadNotificationsCount() {
  const userId = useUserId();
  const { data } = useQuery(unreadQuery(userId));
  useLive(notificationsLive);

  /** Refetches only when the shared count is out of date. */
  const refreshCount = useCallback(() => {
    if (userId) queryClient.prefetchQuery(unreadQuery(userId));
  }, [userId]);

  return { unreadCount: userId ? data ?? 0 : 0, refreshCount };
}
