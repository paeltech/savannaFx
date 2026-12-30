import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays } from 'lucide-react-native';
import { eventsQuery } from '../../lib/queries';
import { parseDate } from '../../lib/format';
import EventCard, { type EventItem } from '../../components/app/EventCard';
import { OFFERINGS } from '../../content/brand';
import NotificationBell from '../../components/app/NotificationBell';
import { Reveal } from '../../components/motion';
import { ChipGroup, EmptyState, Intro, List, Screen, SkeletonList } from '../../components/ui';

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
  const { data: events = [], isLoading, isError, refetch } = useQuery(eventsQuery);
  const loadFailed = isError && events.length === 0;
  const [type, setType] = useState<TypeFilter>('all');
  const onRefresh = () => refetch();

  const now = Date.now();
  const visible = type === 'all' ? events : events.filter((e) => e.type === type);
  const past = visible.filter((e) => hasEnded(e, now)).reverse();
  const groups = [
    { title: 'Upcoming', items: visible.filter((e) => !hasEnded(e, now)) },
    { title: 'Past', items: past },
  ].filter((g) => g.items.length > 0);
  let index = 0;

  return (
    <Screen header="large" title="Events" subtitle={OFFERINGS.events.text} headerRight={<NotificationBell />} onRefresh={onRefresh}>
      {isLoading ? (
        <SkeletonList count={3} lines={4} />
      ) : loadFailed ? (
        <EmptyState tone="error" title="Events could not be loaded" description="Check your connection and try again." action={{ label: 'Try again', onPress: onRefresh }} />
      ) : events.length === 0 ? (
        <EmptyState icon={CalendarDays} title="No events scheduled" description="New events will appear here once they are announced." action={{ label: 'Refresh', onPress: onRefresh }} />
      ) : (
        <>
          <Intro>
            <ChipGroup options={TYPES} value={type} onChange={setType} />
          </Intro>
          {visible.length === 0 && (
            <EmptyState compact icon={CalendarDays} title={`No ${type.toLowerCase()} events`} description="Try another format or see every event." action={{ label: 'Show all events', onPress: () => setType('all') }} />
          )}
          {groups.map((group) => (
            <List key={group.title} label={past.length > 0 ? group.title : undefined}>
              {group.items.map((event) => {
                const i = index++;
                return (
                  <Reveal key={event.id} index={i}>
                    <EventCard event={event} index={events.indexOf(event)} />
                  </Reveal>
                );
              })}
            </List>
          ))}
        </>
      )}
    </Screen>
  );
}
