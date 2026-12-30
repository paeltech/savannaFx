import React, { useState, useEffect } from 'react';
import { CalendarDays } from 'lucide-react-native';
import { supabase } from '../../lib/supabase';
import { parseDate } from '../../lib/format';
import EventCard, { type EventItem } from '../../components/app/EventCard';
import NotificationBell from '../../components/app/NotificationBell';
import { Reveal } from '../../components/motion';
import { ChipGroup, Column, EmptyState, Screen, SkeletonList, Space, Text } from '../../components/ui';

type TypeFilter = 'all' | EventItem['type'];

const TYPES = [
  { value: 'all', label: 'All' },
  { value: 'Physical', label: 'Physical' },
  { value: 'Virtual', label: 'Virtual' },
  { value: 'Hybrid', label: 'Hybrid' },
] as const;

const hasEnded = (event: EventItem, now: number) => {
  const end = event.end_date ?? event.start_date;
  return end != null && parseDate(end).getTime() < now;
};

export default function EventsScreen() {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [type, setType] = useState<TypeFilter>('all');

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

    setLoadFailed(Boolean(error));
    if (error) {
      console.error('Error fetching events:', error);
      setEvents([]);
    } else {
      setEvents(data || []);
    }

    if (showLoading) setIsLoading(false);
  };

  const onRefresh = () => fetchEvents(false);

  const now = Date.now();
  const visible = type === 'all' ? events : events.filter((e) => e.type === type);
  const past = visible.filter((e) => hasEnded(e, now)).reverse();
  const groups = [
    { title: 'Upcoming', items: visible.filter((e) => !hasEnded(e, now)) },
    { title: 'Past', items: past },
  ].filter((g) => g.items.length > 0);
  let index = 0;

  return (
    <Screen header="large" title="Events" subtitle="Webinars, workshops and other events from the SavannaFX community." headerRight={<NotificationBell />} onRefresh={onRefresh}>
      {isLoading ? (
        <SkeletonList count={3} lines={4} />
      ) : loadFailed ? (
        <EmptyState tone="error" title="Events could not be loaded" description="Check your connection and try again." action={{ label: 'Try again', onPress: () => fetchEvents() }} />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No events yet" description="New events will appear here when they are announced." action={{ label: 'Refresh', onPress: onRefresh }} />
      ) : (
        <>
          <ChipGroup options={TYPES} value={type} onChange={setType} />
          {visible.length === 0 && (
            <EmptyState compact icon={CalendarDays} title={`No ${type.toLowerCase()} events`} description="Try another format or see every event." action={{ label: 'Show all events', onPress: () => setType('all') }} />
          )}
          {groups.map((group) => (
            <Column key={group.title} gap={Space.lg}>
              {past.length > 0 && (
                <Text variant="overline" tone="subtle">
                  {group.title}
                </Text>
              )}
              {group.items.map((event) => {
                const i = index++;
                return (
                  <Reveal key={event.id} index={i}>
                    <EventCard event={event} index={events.indexOf(event)} />
                  </Reveal>
                );
              })}
            </Column>
          ))}
        </>
      )}
    </Screen>
  );
}
