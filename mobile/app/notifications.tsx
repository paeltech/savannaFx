import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View } from 'react-native';
import { Bell, CalendarDays, ChartCandlestick, ChartLine, CheckCheck, CircleAlert, CircleCheck, Info, Lightbulb, Lock } from 'lucide-react-native';
import { router } from 'expo-router';
import { supabase } from '../lib/supabase';
import { daysAgo, formatDate, timeAgo } from '../lib/format';
import { Colors, withAlpha } from '../constants/Colors';
import { fetchPaidSignalAccess } from '../../shared/utils/signal-payment';
import { Reveal } from '../components/motion';
import { Button, Card, Column, EmptyState, IconTile, Row, Screen, SegmentedControl, SkeletonList, Space, Text, toast, type IconType, type Tone } from '../components/ui';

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

interface Notification {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  read: boolean;
  created_at: string;
  metadata?: { signal_id?: string; event_id?: string; analysis_id?: string } | null;
}

export default function NotificationsScreen() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>('all');
  const [hasAccess, setHasAccess] = useState(false);

  const fetchNotifications = useCallback(async () => {
    setIsLoading(true);
    const { data: { session } } = await supabase.auth.getSession();
    
    if (!session?.user) {
      setHasAccess(false);
      setIsLoading(false);
      return;
    }

    try {
      setHasAccess(await fetchPaidSignalAccess(supabase, session.user.id));
    } catch (error) {
      console.error('Error checking signal access:', error);
      setHasAccess(false);
    }

    const { data, error } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', session.user.id)
      .order('created_at', { ascending: false })
      .limit(50);

    setLoadFailed(Boolean(error));
    if (error) {
      console.error('Error fetching notifications:', error);
      toast('Notifications could not be loaded.', 'error');
    } else {
      setNotifications(data || []);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchNotifications();

    const channel = supabase
      .channel('public:notifications-list')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'notifications' }, payload => {
        console.log('Notification change received!', payload);
        fetchNotifications();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchNotifications]);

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
    const lockedSignal = !hasAccess && notification.notification_type === 'signal';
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
          <Row gap={Space.md} align="flex-start">
            <IconTile icon={look.icon} tone={look.tone ?? (notification.read ? 'neutral' : 'brand')} />
            <Column gap={2} style={{ flex: 1 }}>
              <Row gap={Space.sm} align="flex-start">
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
      {isLoading && notifications.length === 0 ? (
        <SkeletonList count={4} />
      ) : notifications.length === 0 ? (
        loadFailed ? (
          <EmptyState tone="error" title="Notifications could not be loaded" description="Check your connection and try again." action={{ label: 'Try again', onPress: fetchNotifications }} />
        ) : (
          <EmptyState icon={Bell} title="No notifications" description="Updates will appear here when there is something new." />
        )
      ) : (
        <>
          <SegmentedControl options={filters} value={filter} onChange={setFilter} />
          {groups.length === 0 && (
            <EmptyState compact icon={CheckCheck} title="You are all caught up" description="There are no unread notifications." action={{ label: 'Show all', onPress: () => setFilter('all') }} />
          )}
          {groups.map((group) => (
            <Column key={group.title} gap={Space.md}>
              <Text variant="overline" tone="subtle" style={{ marginTop: Space.xs }}>
                {group.title}
              </Text>
              {group.items.map(renderNotification)}
            </Column>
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
