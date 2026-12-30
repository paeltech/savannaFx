import { Image, StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, MapPin, Users, Video } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { formatDate, formatTime, parseDate } from '../../lib/format';
import CrestRepeat from '../brand/CrestRepeat';
import ShieldContour from '../brand/ShieldContour';
import { Badge, Card, Column, Meta, Radius, Row, Space, Text } from '../ui';

export interface EventItem {
  id: string;
  title: string;
  organizer: string;
  description: string;
  category: string;
  type: 'Physical' | 'Virtual' | 'Hybrid';
  location: string | null;
  capacity: number;
  cover_image_url: string | null;
  start_date: string | null;
  end_date: string | null;
  status: string;
  registration_count?: number;
}

export function EventCover({ event, height = 150, index = 0 }: { event: Pick<EventItem, 'cover_image_url' | 'start_date' | 'type'>; height?: number; index?: number }) {
  const date = event.start_date ? parseDate(event.start_date) : null;
  return (
    <View style={[styles.cover, { height }]}>
      {event.cover_image_url ? (
        <Image source={{ uri: event.cover_image_url }} resizeMode="cover" style={styles.image} />
      ) : index % 2 === 0 ? (
        <ShieldContour centerX={0.8} centerY={0.5} innerSize={60} spacing={34} strokeWidth={1.1} opacityRange={[0.7, 0.15]} maxRings={14} />
      ) : (
        <CrestRepeat scale={0.42} opacity={0.3} />
      )}
      <View style={styles.date}>
        {date ? (
          <>
            <Text variant="overline" tone="brand">
              {formatDate(event.start_date, { month: 'short' })}
            </Text>
            <Text variant="h2" tabular>
              {date.getDate()}
            </Text>
          </>
        ) : (
          <Text variant="label">TBA</Text>
        )}
      </View>
      {event.type ? <Badge label={event.type} tone="neutral" style={styles.type} /> : null}
    </View>
  );
}

export default function EventCard({ event, index = 0, compact = false }: { event: EventItem; index?: number; compact?: boolean }) {
  const when = event.start_date ? `${formatDate(event.start_date, { weekday: 'short' })}, ${formatTime(event.start_date)}` : 'Date to be announced';
  const place = event.location || (event.type === 'Virtual' ? 'Online' : null);
  return (
    <Card padding={0} onPress={() => router.push(`/events/${event.id}`)} accessibilityLabel={`${event.title}, ${formatDate(event.start_date)}`} style={compact && { flex: 1 }}>
      <EventCover event={event} index={index} height={compact ? 112 : 150} />
      <Column gap={Space.sm} style={{ padding: Space.lg }}>
        {event.category && !compact ? (
          <Text variant="overline" tone="brand">
            {event.category}
          </Text>
        ) : null}
        <Text variant={compact ? 'h4' : 'h3'} numberOfLines={2}>
          {event.title}
        </Text>
        {!compact && event.organizer ? (
          <Text variant="bodySmall" tone="subtle">
            Hosted by {event.organizer}
          </Text>
        ) : null}
        {!compact && event.description ? (
          <Text variant="bodySmall" tone="muted" numberOfLines={2}>
            {event.description}
          </Text>
        ) : null}
        <Row gap={Space.lg} wrap style={{ rowGap: 6, marginTop: Space.xs }}>
          <Meta icon={Clock} label={when} />
          {place ? <Meta icon={event.type === 'Virtual' ? Video : MapPin} label={place} /> : null}
          {!compact && event.capacity ? (
            <Meta icon={Users} label={event.registration_count != null ? `${event.registration_count} of ${event.capacity} places taken` : `${event.capacity} places`} />
          ) : null}
        </Row>
      </Column>
    </Card>
  );
}

const styles = StyleSheet.create({
  cover: { backgroundColor: Colors.surfaceRaised, overflow: 'hidden' },
  image: { ...StyleSheet.absoluteFillObject, width: '100%', height: '100%' },
  date: { position: 'absolute', left: Space.md, bottom: Space.md, minWidth: 56, paddingVertical: 6, paddingHorizontal: Space.sm, borderRadius: Radius.md, backgroundColor: Colors.background, alignItems: 'center' },
  type: { position: 'absolute', right: Space.md, top: Space.md, backgroundColor: Colors.background },
});
