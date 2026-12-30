import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { Clock, MapPin, Users, Video } from 'lucide-react-native';
import { Colors } from '../../constants/Colors';
import { formatDate, formatTime, parseDate } from '../../lib/format';
import { remoteImage } from '../../lib/images';
import type { EventItem } from '../../lib/queries';
import CrestRepeat from '../brand/CrestRepeat';
import ShieldContour from '../brand/ShieldContour';
import { Badge, Card, Column, Meta, Photo, Radius, Row, Space, Spacing, Text } from '../ui';

export type { EventItem };

export function EventCover({ event, height = 150, index = 0 }: { event: Pick<EventItem, 'cover_image_url' | 'start_date' | 'type'>; height?: number; index?: number }) {
  const date = event.start_date ? parseDate(event.start_date) : null;
  return (
    <View style={[styles.cover, { height }]}>
      {event.cover_image_url ? (
        <Photo source={remoteImage(event.cover_image_url)} style={styles.image} />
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

function EventCard({ event, index = 0, compact = false }: { event: EventItem; index?: number; compact?: boolean }) {
  const when = event.start_date ? `${formatDate(event.start_date, { weekday: 'short' })}, ${formatTime(event.start_date)}` : 'Date to be announced';
  const place = event.location || (event.type === 'Virtual' ? 'Online' : null);
  return (
    <Card padding={0} onPress={() => router.push(`/events/${event.id}`)} accessibilityLabel={`${event.title}, ${formatDate(event.start_date)}`} style={compact ? styles.fill : undefined}>
      <EventCover event={event} index={index} height={compact ? 112 : 150} />
      <Column style={{ padding: Spacing.card }}>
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
        <Row gap={Spacing.item} wrap style={{ rowGap: Spacing.tight }}>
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

export default memo(EventCard);

const styles = StyleSheet.create({
  fill: { flex: 1 },
  cover: { backgroundColor: Colors.surfaceRaised, overflow: 'hidden' },
  image: { ...StyleSheet.absoluteFill, width: '100%', height: '100%' },
  date: { position: 'absolute', left: Space.md, bottom: Space.md, minWidth: 56, paddingVertical: Space.xs, paddingHorizontal: Space.sm, borderRadius: Radius.md, backgroundColor: Colors.background, alignItems: 'center' },
  type: { position: 'absolute', right: Space.md, top: Space.md, backgroundColor: Colors.background },
});
