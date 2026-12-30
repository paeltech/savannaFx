import React, { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { ArrowRight, ChartCandlestick, History, PencilLine } from 'lucide-react-native';
import { useLocalSearchParams } from 'expo-router';
import { supabase } from '../../lib/supabase';
import { capitalize, formatDateTime, price } from '../../lib/format';
import { Colors } from '../../constants/Colors';
import type { Signal, SignalUpdate } from '../../../shared/types/signal';
import { fetchPaidSignalAccess } from '../../../shared/utils/signal-payment';
import SignalPaywall from '../../components/SignalPaywall';
import NotificationBell from '../../components/app/NotificationBell';
import PriceLadder from '../../components/app/PriceLadder';
import { DirectionBadge, StatusBadge } from '../../components/app/SignalCard';
import { Reveal } from '../../components/motion';
import { Accordion, Card, Column, EmptyState, goBack, KeyValue, List, RiskNote, Row, Screen, Section, SkeletonDetail, Spacing, Text } from '../../components/ui';

const FIELD_LABELS: Record<string, string> = {
  trading_pair: 'Trading pair',
  signal_type: 'Direction',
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
const renderValue = (field: string, v: unknown) => {
  if (v == null) return '—';
  return WORD_FIELDS.includes(field) ? capitalize(String(v)) : price(String(v));
};

export default function SignalDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [signal, setSignal] = useState<Signal | null>(null);
  const [updates, setUpdates] = useState<SignalUpdate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);

  const fetchSignalAndUpdates = useCallback(async (isRefreshing = false) => {
    if (!id) return;
    try {
      if (!isRefreshing) setIsLoading(true);
      const [signalRes, updatesRes] = await Promise.all([
        supabase.from('signals').select('*').eq('id', id).single(),
        supabase
          .from('signal_updates')
          .select('*')
          .eq('signal_id', id)
          .order('created_at', { ascending: true }),
      ]);
      if (signalRes.error) {
        console.error('Error fetching signal:', signalRes.error);
        setSignal(null);
      } else {
        setSignal(signalRes.data);
      }
      if (updatesRes.error) {
        console.error('Error fetching signal updates:', updatesRes.error);
        setUpdates([]);
      } else {
        setUpdates(updatesRes.data || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      if (!isRefreshing) setIsLoading(false);
    }
  }, [id]);

  const refreshAccess = useCallback(async () => {
    const deny = () => {
      setHasAccess(false);
      setSignal(null);
      setUpdates([]);
      setIsLoading(false);
      return false;
    };
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return deny();
    try {
      const paid = await fetchPaidSignalAccess(supabase, session.user.id);
      setHasAccess(paid);
      if (!paid) {
        setSignal(null);
        setUpdates([]);
        setIsLoading(false);
      }
      return paid;
    } catch (error) {
      console.error('Error checking signal access:', error);
      return deny();
    }
  }, []);

  useEffect(() => {
    refreshAccess();
  }, [refreshAccess]);

  useEffect(() => {
    if (id && hasAccess) fetchSignalAndUpdates();
  }, [id, hasAccess, fetchSignalAndUpdates]);

  const onRefresh = async () => {
    const paid = await refreshAccess();
    if (paid) await fetchSignalAndUpdates(true);
  };

  const initialSnapshot = updates.find((u) => u.revision_type === 'initial');
  const updateRevisions = updates.filter((u) => u.revision_type === 'update');

  // Fields that differ from initial snapshot → highlight in copper on Current card
  const currentChangedFields = (() => {
    const base = initialSnapshot?.snapshot;
    if (!signal || !base || typeof base !== 'object') return new Set<string>();
    const changed = new Set<string>();
    const keys: (keyof Signal)[] = [
      'trading_pair', 'signal_type', 'entry_price', 'stop_loss',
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

  if (hasAccess === null || (isLoading && !signal)) {
    return (
      <Screen {...frame}>
        <SkeletonDetail />
      </Screen>
    );
  }

  if (hasAccess === false) {
    return (
      <Screen {...frame} keyboard>
        <SignalPaywall onPaid={refreshAccess} />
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

  return (
    <Screen {...frame} headerRight={<NotificationBell />} onRefresh={onRefresh}>
      <Reveal>
        <Column gap={Spacing.related}>
          <Row wrap>
            <DirectionBadge type={signal.signal_type} />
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

      <List>
        <Reveal index={1}>
          <Card>
            <PriceLadder signal={signal} changed={currentChangedFields} />
          </Card>
        </Reveal>

        <Reveal index={2}>
          <Card>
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
          {updates.length === 0 && <Text tone="muted">No updates for this signal.</Text>}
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
                        {renderValue(field, change?.old)}
                      </Text>
                      <ArrowRight size={14} color={Colors.foregroundSubtle} />
                      <Text variant="bodySmall" weight="bold" tabular style={{ flexShrink: 1 }}>
                        {renderValue(field, change?.new)}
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
                {Object.entries(snapshot).map(([key, val]) => (
                  <KeyValue key={key} label={FIELD_LABELS[key] || key} value={renderValue(key, val)} />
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
