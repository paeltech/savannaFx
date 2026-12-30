import React from 'react';
import { View } from 'react-native';
import { ArrowRight, ChartCandlestick, History, PencilLine } from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { signalQuery, usePaidQuery, useUserId } from '../../lib/queries';
import { capitalize, formatDateTime, price } from '../../lib/format';
import { Colors } from '../../constants/Colors';
import type { Signal, SignalUpdate } from '../../../shared/types/signal';
import { orderTypeDescription, orderTypeLabel, revisionDirections } from '../../../shared/utils/signal-setup';
import SignalPaywall from '../../components/SignalPaywall';
import NotificationBell from '../../components/app/NotificationBell';
import PriceLadder from '../../components/app/PriceLadder';
import { DirectionBadge, StatusBadge } from '../../components/app/SignalCard';
import { Reveal } from '../../components/motion';
import { Accordion, Badge, Card, Column, EmptyState, goBack, Intro, KeyValue, List, RiskNote, Row, Screen, Section, SkeletonCard, SkeletonDetail, Spacing, Text } from '../../components/ui';

const FIELD_LABELS: Record<string, string> = {
  trading_pair: 'Trading pair',
  signal_type: 'Direction',
  order_type: 'Order type',
  entry_price: 'Entry',
  stop_loss: 'Stop loss',
  take_profit_1: 'Target 1',
  take_profit_2: 'Target 2',
  take_profit_3: 'Target 3',
  title: 'Title',
  analysis: 'Analysis',
  confidence_level: 'Confidence',
  status: 'Status',
};

const WORD_FIELDS = ['signal_type', 'confidence_level', 'status'];
const renderValue = (field: string, v: unknown, direction?: string) => {
  if (v == null) return '—';
  if (field === 'order_type') return orderTypeLabel(v, direction) ?? capitalize(String(v));
  return WORD_FIELDS.includes(field) ? capitalize(String(v)) : price(String(v));
};

export default function SignalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useUserId();
  const { access, data, isFetching, refresh: onRefresh } = usePaidQuery(signalQuery(userId, id));
  const hasAccess = userId ? access : false;
  const signal = data?.signal ?? null;
  const historyPending = isFetching && data?.updates === null;
  const updates: SignalUpdate[] = data?.updates ?? [];

  const initialSnapshot = updates.find((u) => u.revision_type === 'initial');
  const updateRevisions = updates.filter((u) => u.revision_type === 'update');

  // Fields that differ from initial snapshot → highlight in copper on Current card
  const currentChangedFields = (() => {
    const base = initialSnapshot?.snapshot;
    if (!signal || !base || typeof base !== 'object') return new Set<string>();
    const changed = new Set<string>();
    const keys: (keyof Signal)[] = [
      'trading_pair', 'signal_type', 'order_type', 'entry_price', 'stop_loss',
      'take_profit_1', 'take_profit_2', 'take_profit_3',
      'confidence_level', 'status',
    ];
    for (const key of keys) {
      const a = signal[key];
      const b = (base as Record<string, unknown>)[key];
      const norm = (v: unknown) => (v == null ? null : typeof v === 'number' ? v : String(v));
      if (norm(a) !== norm(b)) changed.add(key);
    }
    return changed;
  })();

  const frame = { title: 'Signal details', back: '/signals' as const };

  if (hasAccess === null) {
    return (
      <Screen {...frame}>
        <SkeletonDetail />
      </Screen>
    );
  }

  if (hasAccess === false) {
    return (
      <Screen {...frame} keyboard>
        <SignalPaywall onPaid={onRefresh} />
      </Screen>
    );
  }

  if (!signal) {
    return (
      <Screen {...frame}>
        <EmptyState icon={ChartCandlestick} title="Signal not found" description="It may have been removed, or it could not be loaded." action={{ label: 'Back to signals', onPress: () => goBack('/signals') }} />
      </Screen>
    );
  }

  const snapshot = initialSnapshot?.snapshot && typeof initialSnapshot.snapshot === 'object' ? initialSnapshot.snapshot : null;

  const orderType = orderTypeDescription(signal.order_type, signal.signal_type);
  const directions = revisionDirections(updates, signal.signal_type);

  return (
    <Screen {...frame} headerRight={<NotificationBell />} onRefresh={onRefresh}>
      <Intro>
        <Reveal>
          <Column gap={Spacing.related}>
            <Row wrap>
              <DirectionBadge type={signal.signal_type} orderType={signal.order_type} />
              {signal.order_type === 'market' && <Badge label="Market order" />}
              <StatusBadge status={signal.status} />
            </Row>
            <Text variant="display" tone={currentChangedFields.has('trading_pair') ? 'brand' : 'default'}>
              {signal.trading_pair}
            </Text>
            {signal.title ? <Text tone="secondary">{signal.title}</Text> : null}
            <Text variant="caption" tone="subtle">
              Updated {formatDateTime(signal.updated_at)}
            </Text>
          </Column>
        </Reveal>
      </Intro>

      <List>
        <Reveal index={1}>
          <Card>
            <PriceLadder signal={signal} changed={currentChangedFields} />
          </Card>
        </Reveal>

        <Reveal index={2}>
          <Card>
            {orderType && <KeyValue label="Order type" value={orderType} highlight={currentChangedFields.has('order_type')} />}
            {signal.confidence_level && <KeyValue label="Confidence" value={capitalize(signal.confidence_level)} highlight={currentChangedFields.has('confidence_level')} />}
            <KeyValue label="Status" value={capitalize(signal.status)} highlight={currentChangedFields.has('status')} />
            <KeyValue label="Published" value={formatDateTime(signal.created_at)} />
            {currentChangedFields.size > 0 && (
              <Row gap={Spacing.tight} style={{ marginTop: Spacing.related }}>
                <PencilLine size={13} color={Colors.primary} />
                <Text variant="caption" tone="muted">
                  Highlighted values have changed since publication.
                </Text>
              </Row>
            )}
          </Card>
        </Reveal>
      </List>

      {signal.analysis ? (
        <Reveal index={3}>
          <Section title="Reasoning">
            <Text tone="secondary">{signal.analysis}</Text>
          </Section>
        </Reveal>
      ) : null}

      <Reveal index={4}>
        <Section title="Updates">
          {historyPending ? <SkeletonCard lines={2} /> : updates.length === 0 && <Text tone="muted">No updates for this signal.</Text>}
          {[...updateRevisions].reverse().map((rev) => (
            <Card key={rev.id} gap={Spacing.related}>
              <Row>
                <PencilLine size={14} color={Colors.primary} />
                <Text variant="caption" tone="muted">
                  {formatDateTime(rev.created_at)}
                </Text>
              </Row>
              {rev.changes &&
                typeof rev.changes === 'object' &&
                Object.entries(rev.changes).map(([field, change]) => (
                  <Row key={field} justify="space-between" wrap>
                    <Text variant="bodySmall" tone="muted">
                      {FIELD_LABELS[field] || field}
                    </Text>
                    <Row gap={Spacing.tight} style={{ flexShrink: 1 }}>
                      <Text variant="bodySmall" tone="subtle" tabular style={{ textDecorationLine: 'line-through', flexShrink: 1 }}>
                        {renderValue(field, change?.old, directions[rev.id]?.old)}
                      </Text>
                      <ArrowRight size={14} color={Colors.foregroundSubtle} />
                      <Text variant="bodySmall" weight="bold" tabular style={{ flexShrink: 1 }}>
                        {renderValue(field, change?.new, directions[rev.id]?.new)}
                      </Text>
                    </Row>
                  </Row>
                ))}
            </Card>
          ))}
          {snapshot && initialSnapshot && (
            <Accordion title="Original levels" icon={History}>
              <Text variant="caption" tone="subtle">
                Recorded {formatDateTime(initialSnapshot.created_at)}
              </Text>
              <View>
                {Object.entries(snapshot).filter(([key, val]) => key !== 'order_type' || val != null).map(([key, val]) => (
                  <KeyValue key={key} label={FIELD_LABELS[key] || key} value={renderValue(key, val, directions[initialSnapshot.id]?.new)} />
                ))}
              </View>
            </Accordion>
          )}
        </Section>
      </Reveal>

      <RiskNote />
    </Screen>
  );
}
