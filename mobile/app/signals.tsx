import React, { useState, useMemo } from 'react';
import { View } from 'react-native';
import { ChartCandlestick, SlidersHorizontal } from 'lucide-react-native';
import { useLive } from '../lib/cache';
import { signalsLive, signalsQuery, usePaidQuery, useUserId } from '../lib/queries';
import { capitalize, daysAgo } from '../lib/format';
import type { Signal } from '../../shared/types/signal';
import SignalPaywall from '../components/SignalPaywall';
import { OFFERINGS } from '../content/brand';
import NotificationBell from '../components/app/NotificationBell';
import SignalCard from '../components/app/SignalCard';
import { Reveal } from '../components/motion';
import { BottomSheet, Button, Chip, EmptyState, IconButton, Intro, List, RiskNote, Row, Screen, SegmentedControl, SkeletonList, Spacing, Text } from '../components/ui';

type Direction = 'all' | 'buy' | 'sell';

const DIRECTIONS = [
  { value: 'all', label: 'All' },
  { value: 'buy', label: 'Buy' },
  { value: 'sell', label: 'Sell' },
] as const;

const NO_SIGNALS: Signal[] = [];

export default function SignalsScreen() {
  const userId = useUserId();
  const { access, data, refresh: onRefresh } = usePaidQuery(signalsQuery(userId));
  const hasAccess = userId ? access : false;
  const signals = data?.signals ?? NO_SIGNALS;
  const updateCountBySignalId = data?.updates ?? {};
  const [direction, setDirection] = useState<Direction>('all');
  const [status, setStatus] = useState<string>('all');
  const [pair, setPair] = useState<string>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);

  useLive(signalsLive, hasAccess === true);

  const statuses = useMemo(() => Array.from(new Set(signals.map((s) => s.status).filter(Boolean))), [signals]);
  const pairs = useMemo(() => Array.from(new Set(signals.map((s) => s.trading_pair))).sort(), [signals]);
  const extraFilters = (status !== 'all' ? 1 : 0) + (pair !== 'all' ? 1 : 0);
  const clearFilters = () => {
    setStatus('all');
    setPair('all');
  };

  const { visible, groups } = useMemo(() => {
    const visible = signals.filter(
      (s) => (direction === 'all' || s.signal_type === direction) && (status === 'all' || s.status === status) && (pair === 'all' || s.trading_pair === pair),
    );
    const aged = visible.map((s) => ({ s, age: daysAgo(s.created_at) }));
    const groups = [
      { title: 'Today', items: aged.filter((a) => a.age <= 0).map((a) => a.s) },
      { title: 'Yesterday', items: aged.filter((a) => a.age === 1).map((a) => a.s) },
      { title: 'Earlier', items: aged.filter((a) => a.age > 1).map((a) => a.s) },
    ].filter((g) => g.items.length > 0);
    return { visible, groups };
  }, [signals, direction, status, pair]);
  let index = 0;

  if (hasAccess === false) {
    return (
      <Screen tab title="Signals" headerRight={<NotificationBell />} onRefresh={onRefresh} keyboard>
        <SignalPaywall onPaid={onRefresh} />
      </Screen>
    );
  }

  return (
    <Screen
      tab
      title="Signals"
      subtitle={OFFERINGS.signals.text}
      headerRight={
        <>
          {signals.length > 0 && <IconButton icon={SlidersHorizontal} label="Filter signals" badge={extraFilters} accessibilityLabel={extraFilters ? `Filter signals, ${extraFilters} active` : 'Filter signals'} onPress={() => setFiltersOpen(true)} />}
          <NotificationBell />
        </>
      }
      onRefresh={onRefresh}
    >
      {hasAccess === null ? (
        <SkeletonList count={3} lines={3} />
      ) : signals.length === 0 ? (
        <EmptyState icon={ChartCandlestick} title="No signals yet" description="New trade ideas appear here when they are published." action={{ label: 'Refresh', onPress: onRefresh }} />
      ) : (
        <>
          <Intro>
            <SegmentedControl options={DIRECTIONS} value={direction} onChange={setDirection} />
            {extraFilters > 0 && (
              <Row wrap>
                {status !== 'all' && <Chip label={`${capitalize(status)}  ×`} selected onPress={() => setStatus('all')} />}
                {pair !== 'all' && <Chip label={`${pair}  ×`} selected onPress={() => setPair('all')} />}
              </Row>
            )}
          </Intro>
          {groups.length === 0 && (
            <EmptyState
              compact
              icon={SlidersHorizontal}
              title="No signals match these filters"
              action={{
                label: 'Clear filters',
                onPress: () => {
                  clearFilters();
                  setDirection('all');
                },
              }}
            />
          )}
          {groups.map((group) => (
            <List key={group.title} label={group.title}>
              {group.items.map((signal) => (
                <Reveal key={signal.id} index={index++}>
                  <SignalCard signal={signal} updates={updateCountBySignalId[signal.id] ?? 0} />
                </Reveal>
              ))}
            </List>
          ))}
          <RiskNote variant="inline" />
        </>
      )}

      <BottomSheet
        visible={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        title="Filter signals"
        footer={
          <Row>
            <Button label="Reset" variant="secondary" onPress={clearFilters} />
            <Button label={`Show ${visible.length} ${visible.length === 1 ? 'signal' : 'signals'}`} onPress={() => setFiltersOpen(false)} style={{ flex: 1 }} />
          </Row>
        }
      >
        <View style={{ gap: Spacing.heading }}>
          <Text variant="label" tone="secondary">
            Status
          </Text>
          <Row wrap>
            <Chip label="Any" selected={status === 'all'} onPress={() => setStatus('all')} />
            {statuses.map((s) => (
              <Chip key={s} label={capitalize(s)} selected={status === s} onPress={() => setStatus(s)} />
            ))}
          </Row>
        </View>
        <View style={{ gap: Spacing.heading }}>
          <Text variant="label" tone="secondary">
            Market
          </Text>
          <Row wrap>
            <Chip label="Any" selected={pair === 'all'} onPress={() => setPair('all')} />
            {pairs.map((p) => (
              <Chip key={p} label={p} selected={pair === p} onPress={() => setPair(p)} />
            ))}
          </Row>
        </View>
      </BottomSheet>
    </Screen>
  );
}
