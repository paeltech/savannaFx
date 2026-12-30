import React, { useState, useEffect, useCallback } from 'react';
import { Linking, StyleSheet, View } from 'react-native';
import { CalendarDays, CircleCheck, Clock, ExternalLink, LifeBuoy, MapPin, Users, Video } from 'lucide-react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { formatDate, formatTime, parseDate, plural } from '../../lib/format';
import { Colors } from '../../constants/Colors';
import { EventCover, type EventItem } from '../../components/app/EventCard';
import NotificationBell from '../../components/app/NotificationBell';
import { FillBar, Reveal } from '../../components/motion';
import { Button, Card, Column, Divider, EmptyState, goBack, IconTile, List, ListGroup, ListItem, Radius, Row, Screen, Section, showAlert, SkeletonDetail, Space, Spacing, Text, toast } from '../../components/ui';

interface EventDetail extends EventItem {
  registration_start_date: string | null;
  registration_end_date: string | null;
}

const formatDay = (value: string | null) => formatDate(value, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });

const formatMoment = (value: string) =>
  parseDate(value).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });

const sameDay = (a: string, b: string) => parseDate(a).toDateString() === parseDate(b).toDateString();

function schedule(start: string | null, end: string | null) {
  if (!start) return end ? `Ends ${formatMoment(end)}` : undefined;
  if (!end || end === start) return formatTime(start);
  return sameDay(start, end) ? `${formatTime(start)} to ${formatTime(end)}` : `${formatTime(start)}, ends ${formatMoment(end)}`;
}

function registrationWindow(start: string | null, end: string | null) {
  if (start && end) return `From ${formatMoment(start)}\nUntil ${formatMoment(end)}`;
  if (start) return `From ${formatMoment(start)} until the event`;
  return end ? `Until ${formatMoment(end)}` : undefined;
}

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [event, setEvent] = useState<EventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [regCount, setRegCount] = useState<number | null>(null);
  const [userRegistration, setUserRegistration] = useState<{ registration_status: string } | null>(null);
  const [submittingReg, setSubmittingReg] = useState(false);
  const [sessionUserId, setSessionUserId] = useState<string | null>(null);

  const fetchEventData = useCallback(async () => {
    if (!id) return;

    const { data: { session } } = await supabase.auth.getSession();
    setSessionUserId(session?.user?.id ?? null);

    const { data: evt, error } = await supabase
      .from('events')
      .select(
        [
          'id',
          'title',
          'organizer',
          'description',
          'category',
          'type',
          'location',
          'capacity',
          'cover_image_url',
          'start_date',
          'end_date',
          'status',
          'registration_start_date',
          'registration_end_date',
        ].join(', ')
      )
      .eq('id', id)
      .eq('status', 'published')
      .single();

    if (error || !evt) {
      setEvent(null);
      setRegCount(null);
      setUserRegistration(null);
      return;
    }

    setEvent(evt as unknown as EventDetail);

    const { data: rpcData, error: rpcError } = await supabase.rpc('get_event_registration_count', {
      event_uuid: id,
    });
    if (!rpcError && typeof rpcData === 'number') {
      setRegCount(rpcData);
    } else {
      setRegCount(null);
    }

    if (session?.user?.id) {
      const { data: reg } = await supabase
        .from('event_registrations')
        .select('registration_status')
        .eq('event_id', id)
        .eq('user_id', session.user.id)
        .maybeSingle();
      setUserRegistration(reg ?? null);
    } else {
      setUserRegistration(null);
    }
  }, [id]);

  useEffect(() => {
    let alive = true;
    (async () => {
      setLoading(true);
      await fetchEventData();
      if (alive) setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [fetchEventData]);

  const openMaps = (address: string) => {
    const q = encodeURIComponent(address);
    Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${q}`);
  };

  const registrationWindowClosed = (): boolean => {
    if (!event) return false;
    const now = Date.now();
    if (event.registration_start_date) {
      const start = new Date(event.registration_start_date).getTime();
      if (now < start) return true;
    }
    if (event.registration_end_date) {
      const end = new Date(event.registration_end_date).getTime();
      if (now > end) return true;
    }
    return false;
  };

  const isFull = (): boolean => {
    if (regCount == null || event == null) return false;
    return regCount >= event.capacity;
  };

  const activeRegistration = userRegistration
    && ['pending', 'confirmed'].includes(userRegistration.registration_status);

  const handleRegister = async () => {
    if (!event || !id) return;

    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user?.id) {
      showAlert('Sign in required', 'Log in to register for this event.', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Log in', onPress: () => router.push('/auth/login') },
      ]);
      return;
    }

    if (registrationWindowClosed()) {
      toast('Registration for this event is not open right now.', 'info');
      return;
    }

    if (isFull()) {
      toast('This event has reached its capacity.', 'info');
      return;
    }

    if (activeRegistration) {
      return;
    }

    setSubmittingReg(true);
    try {
      const { error } = await supabase.from('event_registrations').insert({
        event_id: id,
        user_id: session.user.id,
        registration_status: 'pending',
      });

      if (error) {
        if (error.code === '23505') {
          toast('You are already registered for this event.', 'info');
          await fetchEventData();
        } else {
          console.error('Registration error:', error);
          toast(error.message ? `Could not register: ${error.message}` : 'Could not register. Try again later.', 'error');
        }
      } else {
        toast('You are registered. Check your notifications for reminders.', 'success');
        await fetchEventData();
      }
    } finally {
      setSubmittingReg(false);
    }
  };

  const frame = { title: 'Event details', back: '/events' as const };

  if (loading || !id) {
    return (
      <Screen {...frame}>
        <SkeletonDetail />
      </Screen>
    );
  }

  if (!event) {
    return (
      <Screen {...frame} onRefresh={fetchEventData}>
        <EmptyState icon={CalendarDays} title="This event is not available" description="It may have been removed, or it could not be loaded." action={{ label: 'Back to events', onPress: () => goBack('/events') }} />
      </Screen>
    );
  }

  const showLocation = Boolean(event.location) && event.type !== 'Virtual';
  const showVirtualNotice = event.type === 'Virtual' || event.type === 'Hybrid';
  const closed = registrationWindowClosed();
  const notOpenYet = event.registration_start_date != null && Date.now() < new Date(event.registration_start_date).getTime();

  let ctaLabel = 'Reserve your place';
  const ctaDisabled = submittingReg || closed || isFull();
  if (isFull()) {
    ctaLabel = 'Event full';
  } else if (closed) {
    ctaLabel = notOpenYet ? 'Registration not open yet' : 'Registration closed';
  }

  const footer = activeRegistration ? (
    <View style={styles.registered}>
      <CircleCheck size={20} color={Colors.gain} />
      <Text variant="label" tone="gain">
        You are registered
      </Text>
    </View>
  ) : (
    <>
      <Button label={ctaLabel} size="lg" loading={submittingReg} disabled={ctaDisabled} onPress={handleRegister} />
      {!sessionUserId && (
        <Text variant="caption" tone="muted" align="center">
          Log in to reserve your place at this event.
        </Text>
      )}
    </>
  );

  return (
    <Screen {...frame} headerRight={<NotificationBell />} onRefresh={fetchEventData} footer={footer}>
      <Reveal>
        <Card padding={0}>
          <EventCover event={event} height={170} />
        </Card>
      </Reveal>

      <Reveal index={1}>
        <Column>
          {event.category ? (
            <Text variant="overline" tone="brand">
              {event.category}
            </Text>
          ) : null}
          <Text variant="h1">{event.title}</Text>
          {event.organizer ? <Text tone="muted">Hosted by {event.organizer}</Text> : null}
        </Column>
      </Reveal>

      <List>
        <Reveal index={2}>
          <ListGroup>
            <ListItem icon={CalendarDays} tone="brand" title={formatDay(event.start_date)} subtitle={schedule(event.start_date, event.end_date)} />
            {showLocation && (
              <ListItem
                icon={MapPin}
                tone="brand"
                title={event.location ?? ''}
                subtitle="Open in Maps"
                right={<ExternalLink size={18} color={Colors.foregroundSubtle} />}
                onPress={() => event.location != null && openMaps(event.location)}
              />
            )}
            {showVirtualNotice && (
              <ListItem
                icon={Video}
                tone="brand"
                title={event.type === 'Hybrid' ? 'In person or online' : 'Online'}
                subtitle={event.type === 'Hybrid' ? 'Join at the venue or online, as announced.' : 'The link and details are shared with registered attendees.'}
              />
            )}
          </ListGroup>
        </Reveal>

        <Reveal index={3}>
          <Card gap={Spacing.item}>
            <Row gap={Spacing.item}>
              <IconTile icon={Users} tone="brand" />
              <Column gap={Space.xxs} style={{ flex: 1 }}>
                <Text variant="label">Attendance</Text>
                <Text variant="bodySmall" tone="muted" tabular>
                  {regCount != null ? `${regCount} of ${event.capacity} places taken` : `Up to ${plural(event.capacity, 'place')}`}
                </Text>
              </Column>
              {regCount != null && event.capacity > 0 && (
                <Text variant="label" tabular>
                  {Math.min(100, Math.round((regCount / event.capacity) * 100))}%
                </Text>
              )}
            </Row>
            {regCount != null && event.capacity > 0 && <FillBar value={regCount / event.capacity} delay={200} />}
            {(event.registration_start_date != null || event.registration_end_date != null) && (
              <>
                <Divider />
                <Row gap={Spacing.related} align="flex-start">
                  <Clock size={14} color={Colors.foregroundSubtle} strokeWidth={1.8} style={{ marginTop: 3 }} />
                  <Column gap={Space.xxs} style={{ flex: 1 }}>
                    <Text variant="caption" weight="bold" tone="secondary">
                      Registration window
                    </Text>
                    <Text variant="bodySmall" tone="muted">
                      {registrationWindow(event.registration_start_date, event.registration_end_date)}
                    </Text>
                  </Column>
                </Row>
              </>
            )}
            {closed && (
              <Text variant="caption" tone="subtle">
                Registration is only open within set dates. Ask the organizer if you are unsure.
              </Text>
            )}
          </Card>
        </Reveal>
      </List>

      {event.description ? (
        <Reveal index={4}>
          <Section title="About this event">
            <Text tone="secondary">{event.description}</Text>
          </Section>
        </Reveal>
      ) : null}

      <Reveal index={5}>
        <Section title="Organizer">
          <Text tone="secondary">{event.organizer}</Text>
          <Button label="Contact through Help" icon={LifeBuoy} variant="outline" onPress={() => router.push('/help')} />
        </Section>
      </Reveal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  registered: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.related,
    minHeight: 56,
    borderRadius: Radius.md,
    backgroundColor: Colors.gainMuted,
  },
});
