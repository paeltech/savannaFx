import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { View } from 'react-native';
import { ChartCandlestick, SlidersHorizontal } from 'lucide-react-native';
import { supabase } from '../lib/supabase';
import { capitalize, daysAgo } from '../lib/format';
import type { Signal } from '../../shared/types/signal';
import { fetchPaidSignalAccess } from '../../shared/utils/signal-payment';
import SignalPaywall from '../components/SignalPaywall';
import NotificationBell from '../components/app/NotificationBell';
import SignalCard from '../components/app/SignalCard';
import { Reveal } from '../components/motion';
import { BottomSheet, Button, Chip, Column, EmptyState, IconButton, RiskNote, Row, Screen, SegmentedControl, SkeletonList, Space, Text } from '../components/ui';

type Direction = 'all' | 'buy' | 'sell';

const DIRECTIONS = [
  { value: 'all', label: 'All' },
  { value: 'buy', label: 'Buy' },
  { value: 'sell', label: 'Sell' },
] as const;

export default function SignalsScreen() {
  const [signals, setSignals] = useState<Signal[]>([]);
  const [updateCountBySignalId, setUpdateCountBySignalId] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [hasAccess, setHasAccess] = useState<boolean | null>(null);
  const [direction, setDirection] = useState<Direction>('all');
  const [status, setStatus] = useState<string>('all');
  const [pair, setPair] = useState<string>('all');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const fetchSignals = useCallback(async (isRefreshing = false) => {
    try {
      if (!isRefreshing) {
        setIsLoading(true);
      }
      const { data, error } = await supabase
        .from('signals')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) {
        console.error('Error fetching signals:', error);
        setSignals([]);
        setUpdateCountBySignalId({});
        return;
      }

      const list = data || [];
      setSignals(list);

      if (list.length === 0) {
        setUpdateCountBySignalId({});
        return;
      }

      const signalIds = list.map((s: Signal) => s.id);
      const { data: updatesData, error: updatesError } = await supabase
        .from('signal_updates')
        .select('signal_id')
        .in('signal_id', signalIds)
        .eq('revision_type', 'update');

      const counts: Record<string, number> = {};
      signalIds.forEach((sid: string) => { counts[sid] = 0; });
      if (!updatesError && updatesData) {
        updatesData.forEach((row: { signal_id: string }) => {
          counts[row.signal_id] = (counts[row.signal_id] ?? 0) + 1;
        });
      }
      setUpdateCountBySignalId(counts);
    } catch (error) {
      console.error('Error fetching signals:', error);
      setSignals([]);
      setUpdateCountBySignalId({});
    } finally {
      if (!isRefreshing) {
        setIsLoading(false);
      }
    }
  }, []);

  const refreshAccess = useCallback(async () => {
    const deny = () => {
      setHasAccess(false);
      setSignals([]);
      setUpdateCountBySignalId({});
      setIsLoading(false);
      return false;
    };
    const { data: { session } } = await supabase.auth.getSession();
    if (!session?.user) return deny();
    try {
      const paid = await fetchPaidSignalAccess(supabase, session.user.id);
      setHasAccess(paid);
      if (!paid) {
        setSignals([]);
        setUpdateCountBySignalId({});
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
    if (!hasAccess) return;
    fetchSignals();

    const channel = supabase
      .channel('signals-changes-page')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'signals' },
        () => { fetchSignals(true); }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'signal_updates' },
        () => { fetchSignals(true); }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [fetchSignals, hasAccess]);

  const onRefresh = async () => {
    const paid = await refreshAccess();
    if (paid) await fetchSignals(true);
  };

  const statuses = useMemo(() => Array.from(new Set(signals.map((s) => s.status).filter(Boolean))), [signals]);
  const pairs = useMemo(() => Array.from(new Set(signals.map((s) => s.trading_pair))).sort(), [signals]);
  const extraFilters = (status !== 'all' ? 1 : 0) + (pair !== 'all' ? 1 : 0);
  const clearFilters = () => {
    setStatus('all');
    setPair('all');
  };

  const visible = signals.filter(
    (s) => (direction === 'all' || s.signal_type === direction) && (status === 'all' || s.status === status) && (pair === 'all' || s.trading_pair === pair),
  );
  const groups = [
    { title: 'Today', items: visible.filter((s) => daysAgo(s.created_at) <= 0) },
    { title: 'Yesterday', items: visible.filter((s) => daysAgo(s.created_at) === 1) },
    { title: 'Earlier', items: visible.filter((s) => daysAgo(s.created_at) > 1) },
  ].filter((g) => g.items.length > 0);
  let index = 0;

  if (hasAccess === false) {
    return (
      <Screen tab title="Signals" headerRight={<NotificationBell />} onRefresh={onRefresh} keyboard>
        <SignalPaywall onPaid={refreshAccess} />
      </Screen>
    );
  }

  return (
    <Screen
      tab
      title="Signals"
      subtitle="Trade ideas with entry, stop loss and targets."
      headerRight={
        <>
          {signals.length > 0 && <IconButton icon={SlidersHorizontal} label="Filter signals" badge={extraFilters} accessibilityLabel={extraFilters ? `Filter signals, ${extraFilters} active` : 'Filter signals'} onPress={() => setFiltersOpen(true)} />}
          <NotificationBell />
        </>
      }
      onRefresh={onRefresh}
    >
      {hasAccess === null || isLoading ? (
        <SkeletonList count={3} lines={3} />
      ) : signals.length === 0 ? (
        <EmptyState icon={ChartCandlestick} title="No signals yet" description="New trade ideas will appear here when they are published." action={{ label: 'Refresh', onPress: onRefresh }} />
      ) : (
        <>
          <SegmentedControl options={DIRECTIONS} value={direction} onChange={setDirection} />
          {extraFilters > 0 && (
            <Row wrap>
              {status !== 'all' && <Chip label={`${capitalize(status)}  ×`} selected onPress={() => setStatus('all')} />}
              {pair !== 'all' && <Chip label={`${pair}  ×`} selected onPress={() => setPair('all')} />}
            </Row>
          )}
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
            <Column key={group.title} gap={Space.md}>
              <Text variant="overline" tone="subtle" style={{ marginTop: Space.xs }}>
                {group.title}
              </Text>
              {group.items.map((signal) => (
                <Reveal key={signal.id} index={index++}>
                  <SignalCard signal={signal} updates={updateCountBySignalId[signal.id] ?? 0} />
                </Reveal>
              ))}
            </Column>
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
        <View style={{ gap: Space.md }}>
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
        <View style={{ gap: Space.md }}>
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
