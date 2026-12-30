import React, { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';
import { Bell, CalendarDays, ChartCandlestick, ChartLine, CheckCheck, CircleAlert, CircleCheck, Info, Lightbulb, Lock } from 'lucide-react-native';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';
import { queryClient, useLive } from '../lib/cache';
import { membershipQuery, notificationsLive, notificationsQuery, refreshNotifications, usePaidQuery, useUserId, type NotificationItem as Notification } from '../lib/queries';
import { daysAgo, formatDate, timeAgo } from '../lib/format';
import { Colors, withAlpha } from '../constants/Colors';
import { Reveal } from '../components/motion';
import { Button, Card, Column, EmptyState, IconTile, Intro, List, Row, Screen, SegmentedControl, SkeletonList, Space, Spacing, Text, toast, type IconType, type Tone } from '../components/ui';

type Filter = 'all' | 'unread';

const LOOKS: Record<string, { icon: IconType; tone?: Tone }> = {
  signal: { icon: ChartCandlestick },
  event: { icon: CalendarDays },
  announcement: { icon: ChartLine },
  tip: { icon: Lightbulb },
  success: { icon: CircleCheck, tone: 'gain' },
  warning: { icon: CircleAlert, tone: 'warning' },
};

const when = (value: string) => (daysAgo(value) < 7 ? timeAgo(value) : formatDate(value, { month: 'short', day: 'numeric' }));

const NO_NOTIFICATIONS: Notification[] = [];

export default function NotificationsScreen() {
  const userId = useUserId();
  const options = notificationsQuery(userId);
  const list = useQuery(options);
  const membership = usePaidQuery(membershipQuery(userId));
  const notifications = list.data ?? NO_NOTIFICATIONS;
  const hasAccess = membership.access === true;
  // Wait for the access check so paid titles are neither shown early nor masked by mistake.
  const isLoading = list.isLoading || (Boolean(userId) && membership.access === null);
  const loadFailed = list.isError;
  const [filter, setFilter] = useState<Filter>('all');
  useLive(notificationsLive);

  useEffect(() => {
    if (list.errorUpdatedAt) toast('Notifications could not be loaded.', 'error');
  }, [list.errorUpdatedAt]);

  const fetchNotifications = () => (userId ? Promise.all([list.refetch(), membership.refresh()]) : undefined);
  const setNotifications = (update: (prev: Notification[]) => Notification[]) => {
    queryClient.setQueryData(options.queryKey, (prev) => prev && update(prev));
    refreshNotifications();
  };

  const markAsRead = async (notificationId: string) => {
    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('id', notificationId);

    if (!error) {
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, read: true } : n)
      );
    }
  };

  const markAllAsRead = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return;

    const { error } = await supabase
      .from('notifications')
      .update({ read: true })
      .eq('user_id', session.user.id)
      .eq('read', false);

    if (!error) {
      setNotifications(prev =>
        prev.map(n => ({ ...n, read: true }))
      );
      toast('All notifications marked as read', 'success');
    } else {
      toast('Notifications could not be marked as read. Try again.', 'error');
    }
  };

  const getActionRoute = (notification: Notification): string | null => {
    const meta: NonNullable<Notification['metadata']> = notification.metadata ?? {};
    switch (notification.notification_type) {
      case 'signal':
        if (meta.signal_id) return `/signals/${meta.signal_id}`;
        return '/signals';
      case 'event':
        if (meta.event_id) return `/events/${meta.event_id}`;
        return '/events';
      case 'announcement':
        if (meta.analysis_id) return `/analysis/${meta.analysis_id}`;
        return '/analysis';
      case 'tip':
        return '/tips';
      default:
        return null;
    }
  };

  const handleNotificationPress = (notification: Notification) => {
    markAsRead(notification.id);
    const route = getActionRoute(notification);
    if (route) {
      router.push(route);
    }
  };

  const groupNotificationsByDate = (allNotifications: Notification[]) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const todayNotifications: Notification[] = [];
    const yesterdayNotifications: Notification[] = [];
    const olderNotifications: Notification[] = [];

    allNotifications.forEach(notification => {
      const notificationDate = new Date(notification.created_at);
      notificationDate.setHours(0, 0, 0, 0);

      if (notificationDate.getTime() === today.getTime()) {
        todayNotifications.push(notification);
      } else if (notificationDate.getTime() === yesterday.getTime()) {
        yesterdayNotifications.push(notification);
      } else {
        olderNotifications.push(notification);
      }
    });

    return { todayNotifications, yesterdayNotifications, olderNotifications };
  };

  const unread = notifications.filter((n) => !n.read);
  const visible = filter === 'unread' ? unread : notifications;
  const { todayNotifications, yesterdayNotifications, olderNotifications } = groupNotificationsByDate(visible);
  const groups = [
    { title: 'Today', items: todayNotifications },
    { title: 'Yesterday', items: yesterdayNotifications },
    { title: 'Earlier', items: olderNotifications },
  ].filter((g) => g.items.length > 0);
  const filters = [
    { value: 'all', label: 'All' },
    { value: 'unread', label: unread.length > 0 ? `Unread (${unread.length})` : 'Unread' },
  ] as const;
  let index = 0;

  const renderNotification = (notification: Notification) => {
    const lockedSignal = !hasAccess && (notification.notification_type === 'signal' || Boolean(notification.metadata?.signal_id));
    const title = lockedSignal ? 'New trading signal' : notification.title;
    const message = lockedSignal ? 'Pay to view this signal.' : notification.message;
    const look = lockedSignal ? { icon: Lock } : LOOKS[notification.notification_type] ?? { icon: Info };
    const time = when(notification.created_at);
    return (
      <Reveal key={notification.id} index={index++}>
        <Card
          onPress={() => handleNotificationPress(notification)}
          style={!notification.read && styles.unread}
          accessibilityLabel={`${notification.read ? '' : 'Unread. '}${title}. ${message}. ${time}`}
        >
          <Row gap={Spacing.item} align="flex-start">
            <IconTile icon={look.icon} tone={look.tone ?? (notification.read ? 'neutral' : 'brand')} />
            <Column gap={Space.xxs} style={{ flex: 1 }}>
              <Row gap={Spacing.related} align="flex-start">
                <Text variant="h4" tone={notification.read ? 'secondary' : 'default'} style={{ flex: 1 }}>
                  {title}
                </Text>
                {!notification.read && <View style={styles.dot} />}
              </Row>
              <Text variant="bodySmall" tone="muted">
                {message}
              </Text>
              <Text variant="caption" tone="subtle" style={{ marginTop: Space.xs }}>
                {time}
              </Text>
            </Column>
          </Row>
        </Card>
      </Reveal>
    );
  };

  return (
    <Screen
      header="large"
      title="Notifications"
      subtitle="Updates on signals, events and analysis."
      headerRight={unread.length > 0 ? <Button label="Mark all as read" icon={CheckCheck} variant="ghost" size="sm" onPress={markAllAsRead} style={styles.markAll} /> : undefined}
      onRefresh={fetchNotifications}
    >
      {isLoading ? (
        <SkeletonList count={4} />
      ) : notifications.length === 0 ? (
        loadFailed ? (
          <EmptyState tone="error" title="Notifications could not be loaded" description="Check your connection and try again." action={{ label: 'Try again', onPress: fetchNotifications }} />
        ) : (
          <EmptyState icon={Bell} title="No notifications" description="Updates will appear here when there is something new." />
        )
      ) : (
        <>
          <Intro>
            <SegmentedControl options={filters} value={filter} onChange={setFilter} />
          </Intro>
          {groups.length === 0 && (
            <EmptyState compact icon={CheckCheck} title="You are all caught up" description="There are no unread notifications." action={{ label: 'Show all', onPress: () => setFilter('all') }} />
          )}
          {groups.map((group) => (
            <List key={group.title} label={group.title}>
              {group.items.map(renderNotification)}
            </List>
          ))}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  unread: { backgroundColor: Colors.surfaceRaised, borderColor: withAlpha(Colors.primary, 0.4) },
  dot: { width: 8, height: 8, borderRadius: 4, marginTop: Space.sm, backgroundColor: Colors.primary },
  markAll: { paddingHorizontal: Space.sm, marginRight: -Space.sm },
});
