import { useCallback } from 'react';
import { router, useFocusEffect } from 'expo-router';
import { Bell } from 'lucide-react-native';
import { useUnreadNotificationsCount } from '../../hooks/use-unread-notifications';
import { IconButton } from '../ui';

export default function NotificationBell() {
  const { unreadCount, refreshCount } = useUnreadNotificationsCount();
  useFocusEffect(
    useCallback(() => {
      refreshCount();
    }, [refreshCount]),
  );
  return <IconButton icon={Bell} label="Notifications" badge={unreadCount} onPress={() => router.push('/notifications')} />;
}
