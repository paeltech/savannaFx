import React, { useState, useEffect } from 'react';
import { View, Text, ScrollView, TouchableOpacity, StyleSheet, ActivityIndicator, Image, RefreshControl } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors } from '../../../shared/constants/colors';
import { ChevronLeft, Bell, Calendar as CalendarIcon, MapPin, Users } from 'lucide-react-native';
import { router } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { useUnreadNotificationsCount } from '../../hooks/use-unread-notifications';
import { Fonts } from '../../constants/Typography';

interface Event {
  id: string;
  title: string;
  organizer: string;
  description: string;
  category: string;
  type: 'Physical' | 'Virtual' | 'Hybrid';
  price_type: 'Free' | 'Paid';
  price: number;
  location: string | null;
  capacity: number;
  cover_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  registration_count?: number;
}

export default function EventsScreen() {
  const [events, setEvents] = useState<Event[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const { unreadCount } = useUnreadNotificationsCount();

  useEffect(() => {
    fetchEvents();
  }, []);

  const fetchEvents = async (showLoading = true) => {
    if (showLoading) setIsLoading(true);

    const { data, error } = await supabase
      .from('events')
      .select('*')
      .eq('status', 'published')
      .order('start_date', { ascending: true });

    if (error) {
      console.error('Error fetching events:', error);
      setEvents([]);
    } else {
      setEvents(data || []);
    }

    if (showLoading) setIsLoading(false);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchEvents(false);
    setRefreshing(false);
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'TBA';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleEventPress = (eventId: string) => {
    router.push(`/events/${eventId}`);
  };

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={Colors.primary}
            colors={[Colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <ChevronLeft size={24} color={Colors.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Events</Text>
          <TouchableOpacity
            style={styles.notificationIcon}
            onPress={() => router.push('/notifications')}
          >
            <Bell size={20} color={Colors.primary} strokeWidth={2} />
            {unreadCount > 0 && (
              <View style={styles.notificationBadge}>
                <Text style={styles.notificationBadgeText}>
                  {unreadCount > 99 ? '99+' : unreadCount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={Colors.primary} />
          </View>
        ) : events.length === 0 ? (
          <View style={styles.emptyState}>
            <CalendarIcon size={48} color={Colors.mutedForeground} />
            <Text style={styles.emptyStateText}>No upcoming events</Text>
          </View>
        ) : (
          <View style={styles.eventsList}>
            {events.map((eventItem) => (
              <TouchableOpacity
                key={eventItem.id}
                style={styles.eventCard}
                onPress={() => handleEventPress(eventItem.id)}
              >
                {eventItem.cover_image_url ? (
                  <Image
                    source={{ uri: eventItem.cover_image_url }}
                    style={styles.eventImage}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.eventImagePlaceholder}>
                    <CalendarIcon size={48} color={Colors.mutedForeground} strokeWidth={2} />
                  </View>
                )}
                <View style={styles.eventBadges}>
                  <View
                    style={[
                      styles.typeBadge,
                      eventItem.type === 'Virtual' && styles.typeBadgeVirtual,
                      eventItem.type === 'Physical' && styles.typeBadgePhysical,
                      eventItem.type === 'Hybrid' && styles.typeBadgeHybrid,
                    ]}
                  >
                    <Text style={styles.typeBadgeText}>{eventItem.type}</Text>
                  </View>
                </View>
                <View style={styles.eventContent}>
                  <Text style={styles.eventTitle}>{eventItem.title}</Text>
                  <Text style={styles.eventOrganizer}>by {eventItem.organizer}</Text>
                  <Text style={styles.eventDescription} numberOfLines={2}>
                    {eventItem.description}
                  </Text>
                  <View style={styles.eventMeta}>
                    <View style={styles.eventMetaRow}>
                      <CalendarIcon size={14} color={Colors.mutedForeground} strokeWidth={1.5} />
                      <Text style={styles.eventMetaText}>{formatDate(eventItem.start_date)}</Text>
                    </View>
                    {eventItem.location != null && (
                      <View style={styles.eventMetaRow}>
                        <MapPin size={14} color={Colors.mutedForeground} strokeWidth={1.5} />
                        <Text style={styles.eventMetaText} numberOfLines={1}>
                          {eventItem.location}
                        </Text>
                      </View>
                    )}
                    <View style={styles.eventMetaRow}>
                      <Users size={14} color={Colors.mutedForeground} strokeWidth={1.5} />
                      <Text style={styles.eventMetaText}>
                        {eventItem.registration_count || 0}/{eventItem.capacity}
                      </Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
  },
  headerTitle: {
    fontSize: 20,
    fontFamily: Fonts.bold,
    color: Colors.foreground,
  },
  notificationIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Colors.card,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 6,
    right: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: Colors.loss,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: Colors.statusForeground,
    fontSize: 10,
    fontFamily: Fonts.bold,
    lineHeight: 12,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    fontFamily: Fonts.regular,
    color: Colors.mutedForeground,
    marginTop: 16,
  },
  eventsList: {
    marginTop: 8,
  },
  eventCard: {
    backgroundColor: Colors.card,
    borderRadius: 16,
    marginBottom: 16,
    overflow: 'hidden',
    position: 'relative',
  },
  eventImage: {
    width: '100%',
    height: 180,
    backgroundColor: Colors.muted,
  },
  eventImagePlaceholder: {
    width: '100%',
    height: 180,
    backgroundColor: Colors.muted,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventBadges: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
  },
  typeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 6,
  },
  typeBadgeVirtual: {
    backgroundColor: Colors.info,
  },
  typeBadgePhysical: {
    backgroundColor: Colors.gain,
  },
  typeBadgeHybrid: {
    backgroundColor: Colors.primary,
  },
  typeBadgeText: {
    fontSize: 11,
    fontFamily: Fonts.bold,
    color: Colors.statusForeground,
    textTransform: 'uppercase',
  },
  eventContent: {
    padding: 16,
  },
  eventTitle: {
    fontSize: 18,
    fontFamily: Fonts.bold,
    color: Colors.foreground,
    marginBottom: 4,
  },
  eventOrganizer: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.mutedForeground,
    marginBottom: 8,
  },
  eventDescription: {
    fontSize: 14,
    fontFamily: Fonts.regular,
    color: Colors.foregroundSecondary,
    lineHeight: 20,
    marginBottom: 12,
  },
  eventMeta: {
    marginTop: 4,
  },
  eventMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  eventMetaText: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: Colors.mutedForeground,
    marginLeft: 8,
    flex: 1,
  },
});
